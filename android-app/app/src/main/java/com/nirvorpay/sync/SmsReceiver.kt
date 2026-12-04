package com.nirvorpay.sync

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

class SmsReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Telephony.Sms.Intents.SMS_RECEIVED_ACTION) {
            val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
            if (messages.isNullOrEmpty()) return

            val sender = messages[0].displayOriginatingAddress ?: ""
            val fullBody = messages.joinToString(separator = "") { it.displayMessageBody ?: "" }

            val parsed = SmsParser.parse(sender, fullBody)
            if (parsed.isValid) {
                // Instantly sync with Nirvor Pay Server
                val pendingResult = goAsync()
                CoroutineScope(Dispatchers.IO).launch {
                    try {
                        pushSmsToServer(context, sender, fullBody)
                    } finally {
                        pendingResult.finish()
                    }
                }
            }
        }
    }

    private fun pushSmsToServer(context: Context, sender: String, rawMessage: String) {
        try {
            val prefs = context.getSharedPreferences("nirvor_prefs", Context.MODE_PRIVATE)
            val serverUrl = prefs.getString("server_url", "https://nirvorpaybd.com") ?: return
            val token = prefs.getString("device_token", null) ?: return

            val url = URL("$serverUrl/api/v1/device/sms-sync")
            val conn = url.openConnection() as HttpURLConnection
            conn.requestMethod = "POST"
            conn.setRequestProperty("Content-Type", "application/json")
            conn.setRequestProperty("Authorization", "Bearer $token")
            conn.connectTimeout = 8000
            conn.readTimeout = 8000
            conn.doOutput = true

            val payload = JSONObject().apply {
                put("sender", sender)
                put("raw_message", rawMessage)
            }

            conn.outputStream.use { os ->
                os.write(payload.toString().toByteArray())
            }

            val code = conn.responseCode
            conn.disconnect()
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
}
