package com.nirvorpay.sync

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import kotlinx.coroutines.*
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : AppCompatActivity() {

    private val NOTIF_PERMISSION_CODE = 2002
    private val uiScope = CoroutineScope(Dispatchers.Main + SupervisorJob())

    private lateinit var statusText: TextView
    private lateinit var appVersionText: TextView
    private lateinit var connectedStoreText: TextView
    private lateinit var notifStatusText: TextView
    private lateinit var lastSyncText: TextView
    private lateinit var updateTitleText: TextView
    private lateinit var updateNotesText: TextView
    private lateinit var updateCheckStatusText: TextView
    private lateinit var updateCard: LinearLayout
    private lateinit var connectedSection: LinearLayout
    private lateinit var step2Card: LinearLayout
    private lateinit var codeInput: EditText
    private lateinit var urlInput: EditText
    private lateinit var pairButton: Button
    private lateinit var notifPermButton: Button
    private lateinit var disconnectButton: Button
    private lateinit var updateButton: Button
    private lateinit var checkUpdateButton: Button

    private var pendingUpdateApkUrl: String? = null
    private var awaitingInstallPermission = false
    private var isDownloadingUpdate = false
    private var lastUpdateCheckMs = 0L

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        statusText = findViewById(R.id.tvStatus)
        appVersionText = findViewById(R.id.tvAppVersion)
        connectedStoreText = findViewById(R.id.tvConnectedStore)
        notifStatusText = findViewById(R.id.tvNotifStatus)
        lastSyncText = findViewById(R.id.tvLastSync)
        updateTitleText = findViewById(R.id.tvUpdateTitle)
        updateNotesText = findViewById(R.id.tvUpdateNotes)
        updateCheckStatusText = findViewById(R.id.tvUpdateCheckStatus)
        updateCard = findViewById(R.id.layoutUpdateCard)
        connectedSection = findViewById(R.id.layoutConnectedSection)
        step2Card = findViewById(R.id.layoutStep2Card)
        codeInput = findViewById(R.id.etPairingCode)
        urlInput = findViewById(R.id.etServerUrl)
        pairButton = findViewById(R.id.btnPair)
        notifPermButton = findViewById(R.id.btnNotifPermission)
        disconnectButton = findViewById(R.id.btnDisconnect)
        updateButton = findViewById(R.id.btnUpdateApp)
        checkUpdateButton = findViewById(R.id.btnCheckUpdate)

        appVersionText.text = "ভার্সন v${getCurrentVersionName()}"
        loadSavedSettings()
        requestPostNotificationIfNeeded()
        checkForAppUpdate(manual = false)

        updateButton.setOnClickListener {
            startInAppUpdate()
        }

        checkUpdateButton.setOnClickListener {
            checkForAppUpdate(manual = true)
        }

        notifPermButton.setOnClickListener {
            try {
                startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
            } catch (_: Exception) {
                Toast.makeText(this, "Settings -> Notification access থেকে চালু করুন", Toast.LENGTH_LONG).show()
            }
        }

        pairButton.setOnClickListener {
            val code = codeInput.text.toString().trim()
            var server = urlInput.text.toString().trim().trimEnd('/')
            if (server.isEmpty()) server = "https://nirvorpay.xyz"
            if (!server.startsWith("https://")) {
                Toast.makeText(this, "নিরাপত্তার জন্য https:// URL ব্যবহার করুন", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            if (code.length != 6) {
                Toast.makeText(this, "৬-সংখ্যার পেয়ারিং কোড দিন", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            performPairing(code, server)
        }

        disconnectButton.setOnClickListener {
            val prefs = getSharedPreferences("nirvor_prefs", Context.MODE_PRIVATE)
            prefs.edit().remove("device_token").remove("brand_name").apply()
            codeInput.setText("")
            stopService(Intent(this, SyncForegroundService::class.java))
            loadSavedSettings()
            Toast.makeText(this, "ডিভাইস ডিসকানেক্ট করা হয়েছে", Toast.LENGTH_SHORT).show()
        }
    }

    override fun onResume() {
        super.onResume()
        refreshNotificationAccessStatus()
        val prefs = getSharedPreferences("nirvor_prefs", Context.MODE_PRIVATE)
        val lastSync = prefs.getString("last_sync_info", null)
        if (!lastSync.isNullOrBlank()) {
            lastSyncText.visibility = View.VISIBLE
            lastSyncText.text = "সর্বশেষ সিঙ্ক: $lastSync"
        }
        if (awaitingInstallPermission && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (packageManager.canRequestPackageInstalls()) {
                awaitingInstallPermission = false
                startInAppUpdate()
            }
        }
        if (System.currentTimeMillis() - lastUpdateCheckMs > 30_000L) {
            checkForAppUpdate(manual = false)
        }
    }

    private fun refreshNotificationAccessStatus() {
        val enabled = NotificationManagerCompat.getEnabledListenerPackages(this).contains(packageName)
        if (enabled) {
            notifStatusText.text = "নোটিফিকেশন সিঙ্ক অনুমতি: চালু আছে"
            notifStatusText.setBackgroundResource(R.drawable.bg_badge_green)
            notifStatusText.setTextColor(0xFF047857.toInt())
            notifPermButton.text = "সেটিংস দেখুন"
        } else {
            notifStatusText.text = "নোটিফিকেশন সিঙ্ক অনুমতি: বন্ধ আছে (চালু করুন)"
            notifStatusText.setBackgroundResource(R.drawable.bg_badge_amber)
            notifStatusText.setTextColor(0xFFB45309.toInt())
            notifPermButton.text = "নোটিফিকেশন অ্যাক্সেস চালু করুন"
        }
    }

    private fun loadSavedSettings() {
        val prefs = getSharedPreferences("nirvor_prefs", Context.MODE_PRIVATE)
        val token = prefs.getString("device_token", null)
        val brandName = prefs.getString("brand_name", null)
        val server = prefs.getString("server_url", "https://nirvorpay.xyz")
        urlInput.setText(server)

        if (token != null) {
            statusText.visibility = View.GONE
            connectedSection.visibility = View.VISIBLE
            step2Card.visibility = View.GONE
            connectedStoreText.text = "${brandName ?: "মার্চেন্ট স্টোর"} • সার্ভারের সাথে সংযুক্ত"
            startSyncService()
        } else {
            statusText.visibility = View.VISIBLE
            statusText.text = "অসংযুক্ত — ৬-সংখ্যার কোড দিয়ে পেয়ার করুন"
            statusText.setBackgroundResource(R.drawable.bg_badge_amber)
            statusText.setTextColor(0xFFB45309.toInt())
            connectedSection.visibility = View.GONE
            step2Card.visibility = View.VISIBLE
        }
    }

    private fun performPairing(code: String, serverUrl: String) {
        pairButton.isEnabled = false
        pairButton.text = "সংযুক্ত হচ্ছে..."

        uiScope.launch {
            try {
                val result = withContext(Dispatchers.IO) {
                    val url = URL("$serverUrl/api/v1/device/pair")
                    val conn = url.openConnection() as HttpURLConnection
                    conn.requestMethod = "POST"
                    conn.setRequestProperty("Content-Type", "application/json")
                    conn.connectTimeout = 10000
                    conn.readTimeout = 10000
                    conn.doOutput = true

                    val payload = JSONObject().apply {
                        put("pairing_code", code)
                        put("device_name", "${Build.MANUFACTURER} ${Build.MODEL}")
                        put("sim_operator", "Dual SIM BD")
                        put("app_version", "2.2.0")
                    }

                    conn.outputStream.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)) }

                    val responseCode = conn.responseCode
                    val stream = if (responseCode in 200..299) conn.inputStream else conn.errorStream
                    val body = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
                    conn.disconnect()
                    Pair(responseCode, body)
                }

                if (result.first == 200) {
                    val json = JSONObject(result.second)
                    val token = json.getString("device_token")
                    val brandObj = json.optJSONObject("brand")
                    val brandName = brandObj?.optString("name")
                        ?: json.optString("brand_name", "মার্চেন্ট স্টোর")

                    val prefs = getSharedPreferences("nirvor_prefs", Context.MODE_PRIVATE)
                    prefs.edit()
                        .putString("device_token", token)
                        .putString("brand_name", brandName)
                        .putString("server_url", serverUrl)
                        .apply()

                    loadSavedSettings()
                    Toast.makeText(this@MainActivity, "সফলভাবে সংযুক্ত হয়েছে!", Toast.LENGTH_LONG).show()
                } else {
                    val errMsg = try {
                        JSONObject(result.second).optString("message", "ভুল পেয়ারিং কোড!")
                    } catch (_: Exception) {
                        "ভুল পেয়ারিং কোড!"
                    }
                    Toast.makeText(this@MainActivity, errMsg, Toast.LENGTH_LONG).show()
                }
            } catch (e: Exception) {
                Toast.makeText(this@MainActivity, "সার্ভার কানেকশন এরর: ${e.message}", Toast.LENGTH_LONG).show()
            } finally {
                pairButton.isEnabled = true
                pairButton.text = "কানেক্ট ও সিঙ্ক শুরু করুন"
            }
        }
    }

    private fun startSyncService() {
        val serviceIntent = Intent(this, SyncForegroundService::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(serviceIntent)
        } else {
            startService(serviceIntent)
        }
    }

    private fun requestPostNotificationIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), NOTIF_PERMISSION_CODE)
            }
        }
    }

    private fun getCurrentVersionCode(): Long {
        return try {
            val pInfo = packageManager.getPackageInfo(packageName, 0)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                pInfo.longVersionCode
            } else {
                @Suppress("DEPRECATION")
                pInfo.versionCode.toLong()
            }
        } catch (_: Exception) {
            1L
        }
    }

    private fun getCurrentVersionName(): String {
        return try {
            packageManager.getPackageInfo(packageName, 0).versionName ?: "2.2.0"
        } catch (_: Exception) {
            "2.2.0"
        }
    }

    private fun checkForAppUpdate(manual: Boolean = false) {
        val prefs = getSharedPreferences("nirvor_prefs", Context.MODE_PRIVATE)
        val baseUrl = (prefs.getString("server_url", "https://nirvorpay.xyz") ?: "https://nirvorpay.xyz").trimEnd('/')
        lastUpdateCheckMs = System.currentTimeMillis()

        if (manual) {
            checkUpdateButton.isEnabled = false
            checkUpdateButton.text = "চেক করা হচ্ছে..."
        }

        uiScope.launch {
            try {
                val jsonText = withContext(Dispatchers.IO) {
                    val conn = URL("$baseUrl/api/v1/app/version?t=${System.currentTimeMillis()}").openConnection() as HttpURLConnection
                    conn.requestMethod = "GET"
                    conn.connectTimeout = 8000
                    conn.readTimeout = 8000
                    val code = conn.responseCode
                    val body = if (code == 200) conn.inputStream.bufferedReader().use { it.readText() } else ""
                    conn.disconnect()
                    body
                }

                if (jsonText.isNotBlank()) {
                    val json = JSONObject(jsonText)
                    val latestCode = json.optLong("latest_version_code", 0L)
                    val latestName = json.optString("latest_version_name", "")
                    val apkUrl = json.optString("apk_url", "")
                    val changelog = json.optString("changelog", "নতুন ফিচার ও উন্নতি পেতে সরাসরি আপডেট করুন।")

                    if (latestCode > getCurrentVersionCode() && apkUrl.startsWith("https://")) {
                        pendingUpdateApkUrl = apkUrl
                        updateTitleText.text = "নতুন আপডেট পাওয়া গেছে (v$latestName)"
                        updateNotesText.text = changelog
                        updateCard.visibility = View.VISIBLE
                        updateCheckStatusText.text = "নতুন ভার্সন v$latestName উপলব্ধ! উপরের নীল কার্ড থেকে এখনই আপডেট করুন।"
                        if (manual) {
                            Toast.makeText(this@MainActivity, "নতুন আপডেট v$latestName পাওয়া গেছে!", Toast.LENGTH_LONG).show()
                        }
                    } else {
                        updateCard.visibility = View.GONE
                        updateCheckStatusText.text = "আপনি সর্বশেষ ভার্সন (v${getCurrentVersionName()}) ব্যবহার করছেন।"
                        if (manual) {
                            Toast.makeText(this@MainActivity, "আপনি সর্বশেষ ভার্সন ব্যবহার করছেন!", Toast.LENGTH_SHORT).show()
                        }
                    }
                } else if (manual) {
                    Toast.makeText(this@MainActivity, "আপডেট সার্ভার থেকে তথ্য পাওয়া যায়নি", Toast.LENGTH_SHORT).show()
                }
            } catch (_: Exception) {
                if (manual) {
                    Toast.makeText(this@MainActivity, "ইন্টারনেট সংযোগ চেক করে আবার চেষ্টা করুন", Toast.LENGTH_SHORT).show()
                }
            } finally {
                if (manual) {
                    checkUpdateButton.isEnabled = true
                    checkUpdateButton.text = "আপডেট চেক করুন"
                }
            }
        }
    }

    private fun startInAppUpdate() {
        val apkUrl = pendingUpdateApkUrl ?: return
        if (isDownloadingUpdate) return

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !packageManager.canRequestPackageInstalls()) {
            awaitingInstallPermission = true
            Toast.makeText(this, "আপডেট ইনস্টল করার অনুমতি (Allow from this source) চালু করুন", Toast.LENGTH_LONG).show()
            try {
                startActivity(
                    Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES).apply {
                        data = Uri.parse("package:$packageName")
                    }
                )
            } catch (_: Exception) {
                awaitingInstallPermission = false
            }
            return
        }

        isDownloadingUpdate = true
        updateButton.isEnabled = false
        updateButton.text = "ডাউনলোড হচ্ছে..."

        uiScope.launch {
            try {
                val apkFile = withContext(Dispatchers.IO) {
                    val outFile = File(cacheDir, "nirvorpay-update.apk")
                    if (outFile.exists()) outFile.delete()

                    val conn = URL(apkUrl).openConnection() as HttpURLConnection
                    conn.instanceFollowRedirects = true
                    conn.connectTimeout = 15000
                    conn.readTimeout = 30000

                    val totalBytes = conn.contentLengthLong
                    conn.inputStream.use { input ->
                        FileOutputStream(outFile).use { output ->
                            val buffer = ByteArray(8192)
                            var downloaded = 0L
                            var lastPercent = -1
                            while (true) {
                                val read = input.read(buffer)
                                if (read == -1) break
                                output.write(buffer, 0, read)
                                downloaded += read
                                if (totalBytes > 0) {
                                    val pct = ((downloaded * 100) / totalBytes).toInt()
                                    if (pct != lastPercent && (pct % 5 == 0 || pct == 100)) {
                                        lastPercent = pct
                                        withContext(Dispatchers.Main) {
                                            updateButton.text = "ডাউনলোড হচ্ছে... $pct%"
                                        }
                                    }
                                }
                            }
                        }
                    }
                    conn.disconnect()
                    outFile
                }

                if (apkFile.exists() && apkFile.length() > 100_000L) {
                    val contentUri = FileProvider.getUriForFile(
                        this@MainActivity,
                        "$packageName.fileprovider",
                        apkFile
                    )
                    val installIntent = Intent(Intent.ACTION_VIEW).apply {
                        setDataAndType(contentUri, "application/vnd.android.package-archive")
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    startActivity(installIntent)
                } else {
                    Toast.makeText(this@MainActivity, "আপডেট ফাইল ডাউনলোড ব্যর্থ হয়েছে", Toast.LENGTH_LONG).show()
                }
            } catch (e: Exception) {
                Toast.makeText(this@MainActivity, "আপডেট ডাউনলোড এরর: ${e.message}", Toast.LENGTH_LONG).show()
            } finally {
                isDownloadingUpdate = false
                updateButton.isEnabled = true
                updateButton.text = "এখনই আপডেট করুন"
            }
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        uiScope.cancel()
    }
}
