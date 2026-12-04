package com.nirvorpay.sync

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import kotlinx.coroutines.*
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : AppCompatActivity() {

    private val NOTIF_PERMISSION_CODE = 2002
    private val uiScope = CoroutineScope(Dispatchers.Main + SupervisorJob())

    private lateinit var statusText: TextView
    private lateinit var notifStatusText: TextView
    private lateinit var lastSyncText: TextView
    private lateinit var codeInput: EditText
    private lateinit var urlInput: EditText
    private lateinit var pairButton: Button
    private lateinit var notifPermButton: Button
    private lateinit var disconnectButton: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        statusText = findViewById(R.id.tvStatus)
        notifStatusText = findViewById(R.id.tvNotifStatus)
        lastSyncText = findViewById(R.id.tvLastSync)
        codeInput = findViewById(R.id.etPairingCode)
        urlInput = findViewById(R.id.etServerUrl)
        pairButton = findViewById(R.id.btnPair)
        notifPermButton = findViewById(R.id.btnNotifPermission)
        disconnectButton = findViewById(R.id.btnDisconnect)

        loadSavedSettings()
        requestPostNotificationIfNeeded()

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
            statusText.text = "সংযুক্ত: ${brandName ?: "মার্চেন্ট স্টোর"} (সক্রিয়)"
            statusText.setBackgroundResource(R.drawable.bg_badge_green)
            statusText.setTextColor(0xFF047857.toInt())
            disconnectButton.visibility = View.VISIBLE
            startSyncService()
        } else {
            statusText.text = "অসংযুক্ত — ৬-সংখ্যার কোড দিয়ে পেয়ার করুন"
            statusText.setBackgroundResource(R.drawable.bg_badge_amber)
            statusText.setTextColor(0xFFB45309.toInt())
            disconnectButton.visibility = View.GONE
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
                        put("app_version", "2.0.0")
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

    override fun onDestroy() {
        super.onDestroy()
        uiScope.cancel()
    }
}
