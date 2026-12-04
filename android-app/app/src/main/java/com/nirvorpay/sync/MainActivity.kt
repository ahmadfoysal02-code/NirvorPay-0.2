package com.nirvorpay.sync

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import kotlinx.coroutines.*
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : AppCompatActivity() {

    private val PERMISSION_REQUEST_CODE = 2001
    private lateinit var statusText: TextView
    private lateinit var codeInput: EditText
    private lateinit var urlInput: EditText
    private lateinit var pairButton: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        statusText = findViewById(R.id.tvStatus)
        codeInput = findViewById(R.id.etPairingCode)
        urlInput = findViewById(R.id.etServerUrl)
        pairButton = findViewById(R.id.btnPair)

        loadSavedSettings()
        checkAndRequestPermissions()
        requestIgnoreBatteryOptimizations()

        pairButton.setOnClickListener {
            val code = codeInput.text.toString().trim()
            val server = urlInput.text.toString().trim()
            if (code.length != 6) {
                Toast.makeText(this, "৬-সংখ্যার কোড দিন", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            performPairing(code, server)
        }
    }

    private fun loadSavedSettings() {
        val prefs = getSharedPreferences("nirvor_prefs", Context.MODE_PRIVATE)
        val token = prefs.getString("device_token", null)
        val brandName = prefs.getString("brand_name", null)
        val server = prefs.getString("server_url", "https://nirvor-pay.ahmadfoysal02.workers.dev")
        urlInput.setText(server)

        if (token != null) {
            statusText.text = "সংযুক্ত: $brandName (সক্রিয়)"
            startSyncService()
        } else {
            statusText.text = "অসংযুক্ত (কোড দিয়ে পেয়ার করুন)"
        }
    }

    private fun performPairing(code: String, serverUrl: String) {
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val url = URL("$serverUrl/api/v1/device/pair")
                val conn = url.openConnection() as HttpURLConnection
                conn.requestMethod = "POST"
                conn.setRequestProperty("Content-Type", "application/json")
                conn.doOutput = true

                val payload = JSONObject().apply {
                    put("pairing_code", code)
                    put("device_name", "${Build.MANUFACTURER} ${Build.MODEL}")
                    put("sim_operator", "Dual SIM BD")
                    put("app_version", "1.2.0")
                }

                conn.outputStream.use { it.write(payload.toString().toByteArray()) }

                val responseCode = conn.responseCode
                if (responseCode == 200) {
                    val resp = conn.inputStream.bufferedReader().use { it.readText() }
                    val json = JSONObject(resp)
                    val token = json.getString("device_token")
                    val brandName = json.optString("brand_name", "স্টোর")

                    val prefs = getSharedPreferences("nirvor_prefs", Context.MODE_PRIVATE)
                    prefs.edit()
                        .putString("device_token", token)
                        .putString("brand_name", brandName)
                        .putString("server_url", serverUrl)
                        .apply()

                    withContext(Dispatchers.Main) {
                        statusText.text = "সংযুক্ত: $brandName (সক্রিয়)"
                        Toast.makeText(this@MainActivity, "সফলভাবে সংযুক্ত হয়েছে!", Toast.LENGTH_LONG).show()
                        startSyncService()
                    }
                } else {
                    withContext(Dispatchers.Main) {
                        Toast.makeText(this@MainActivity, "ভুল পেয়ারিং কোড!", Toast.LENGTH_LONG).show()
                    }
                }
            } catch (e: Exception) {
                withContext(Dispatchers.Main) {
                    Toast.makeText(this@MainActivity, "সার্ভার কানেকশন এরর: ${e.message}", Toast.LENGTH_LONG).show()
                }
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

    private fun checkAndRequestPermissions() {
        val permissions = mutableListOf(
            Manifest.permission.RECEIVE_SMS,
            Manifest.permission.READ_SMS
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            permissions.add(Manifest.permission.POST_NOTIFICATIONS)
        }

        val needed = permissions.filter {
            ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED
        }

        if (needed.isNotEmpty()) {
            ActivityCompat.requestPermissions(this, needed.toTypedArray(), PERMISSION_REQUEST_CODE)
        }
    }

    private fun requestIgnoreBatteryOptimizations() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            if (!pm.isIgnoringBatteryOptimizations(packageName)) {
                val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                    data = Uri.parse("package:$packageName")
                }
                try {
                    startActivity(intent)
                } catch (_: Exception) {}
            }
        }
    }
}
