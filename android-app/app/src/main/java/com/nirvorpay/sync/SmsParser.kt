package com.nirvorpay.sync

import java.util.regex.Pattern

data class ParsedSms(
    val isValid: Boolean,
    val provider: String,
    val amount: Double,
    val trxId: String,
    val customerPhone: String?,
    val rawMessage: String,
    val sender: String
)

object SmsParser {

    fun parse(sender: String, message: String): ParsedSms {
        val cleanSender = sender.trim().uppercase()
        val text = message.trim()

        // 1. bKash (16247 or bKash)
        if (cleanSender.contains("BKASH") || cleanSender.contains("16247") || text.contains("TrxID", ignoreCase = true)) {
            val trxPattern = Pattern.compile("TrxID\\s+([A-Za-z0-9]+)", Pattern.CASE_INSENSITIVE)
            val amtPattern = Pattern.compile("Tk\\s*([0-9,.]+)", Pattern.CASE_INSENSITIVE)
            val phonePattern = Pattern.compile("(?:from|sender:?)\\s*(01[0-9]{9})", Pattern.CASE_INSENSITIVE)

            val trxMatcher = trxPattern.matcher(text)
            val amtMatcher = amtPattern.matcher(text)
            val phoneMatcher = phonePattern.matcher(text)

            if (trxMatcher.find() && amtMatcher.find()) {
                val amtStr = amtMatcher.group(1)?.replace(",", "") ?: "0"
                val phone = if (phoneMatcher.find()) phoneMatcher.group(1) else null
                return ParsedSms(
                    isValid = true,
                    provider = "bkash",
                    amount = amtStr.toDoubleOrNull() ?: 0.0,
                    trxId = trxMatcher.group(1)!!.uppercase(),
                    customerPhone = phone,
                    rawMessage = text,
                    sender = cleanSender
                )
            }
        }

        // 2. Nagad (16167 or Nagad)
        if (cleanSender.contains("NAGAD") || cleanSender.contains("16167") || text.contains("TxnID", ignoreCase = true)) {
            val nagadAmt = Pattern.compile("Amount:\\s*Tk\\s*([0-9,.]+)", Pattern.CASE_INSENSITIVE).matcher(text)
            val nagadTxn = Pattern.compile("TxnID:\\s*([A-Za-z0-9]+)", Pattern.CASE_INSENSITIVE).matcher(text)
            val nagadPhone = Pattern.compile("Sender:\\s*(01[0-9]{9})", Pattern.CASE_INSENSITIVE).matcher(text)

            if (nagadAmt.find() && nagadTxn.find()) {
                val amtStr = nagadAmt.group(1)?.replace(",", "") ?: "0"
                val phone = if (nagadPhone.find()) nagadPhone.group(1) else null
                return ParsedSms(
                    isValid = true,
                    provider = "nagad",
                    amount = amtStr.toDoubleOrNull() ?: 0.0,
                    trxId = nagadTxn.group(1)!!.uppercase(),
                    customerPhone = phone,
                    rawMessage = text,
                    sender = cleanSender
                )
            }
        }

        // 3. Rocket (16216)
        if (cleanSender.contains("ROCKET") || cleanSender.contains("16216") || text.contains("Rocket", ignoreCase = true)) {
            val rocketTxn = Pattern.compile("TxnId:\\s*([A-Za-z0-9]+)", Pattern.CASE_INSENSITIVE).matcher(text)
            val rocketAmt = Pattern.compile("Tk\\s*([0-9,.]+)", Pattern.CASE_INSENSITIVE).matcher(text)
            val rocketPhone = Pattern.compile("from\\s*(01[0-9]{9})", Pattern.CASE_INSENSITIVE).matcher(text)

            if (rocketTxn.find() && rocketAmt.find()) {
                val amtStr = rocketAmt.group(1)?.replace(",", "") ?: "0"
                val phone = if (rocketPhone.find()) rocketPhone.group(1) else null
                return ParsedSms(
                    isValid = true,
                    provider = "rocket",
                    amount = amtStr.toDoubleOrNull() ?: 0.0,
                    trxId = rocketTxn.group(1)!!.uppercase(),
                    customerPhone = phone,
                    rawMessage = text,
                    sender = cleanSender
                )
            }
        }

        // 4. Upay (16268 or UPAY)
        if (cleanSender.contains("UPAY") || cleanSender.contains("16268") || text.contains("Upay", ignoreCase = true)) {
            val upayTxn = Pattern.compile("(?:TrxID|TxnId)[:\\s]+([A-Za-z0-9]+)", Pattern.CASE_INSENSITIVE).matcher(text)
            val upayAmt = Pattern.compile("Tk\\s*([0-9,.]+)", Pattern.CASE_INSENSITIVE).matcher(text)
            val upayPhone = Pattern.compile("(?:from|sender:?)\\s*(01[0-9]{9})", Pattern.CASE_INSENSITIVE).matcher(text)

            if (upayTxn.find() && upayAmt.find()) {
                val amtStr = upayAmt.group(1)?.replace(",", "") ?: "0"
                val phone = if (upayPhone.find()) upayPhone.group(1) else null
                return ParsedSms(
                    isValid = true,
                    provider = "upay",
                    amount = amtStr.toDoubleOrNull() ?: 0.0,
                    trxId = upayTxn.group(1)!!.uppercase(),
                    customerPhone = phone,
                    rawMessage = text,
                    sender = cleanSender
                )
            }
        }

        // Fallback generic scanner
        val genericTrx = Pattern.compile("(?:TrxID|TxnID)[:\\s]+([A-Za-z0-9]+)", Pattern.CASE_INSENSITIVE).matcher(text)
        val genericAmt = Pattern.compile("Tk\\s*([0-9,.]+)", Pattern.CASE_INSENSITIVE).matcher(text)

        if (genericTrx.find() && genericAmt.find()) {
            val amtStr = genericAmt.group(1)?.replace(",", "") ?: "0"
            return ParsedSms(
                isValid = true,
                provider = "other",
                amount = amtStr.toDoubleOrNull() ?: 0.0,
                trxId = genericTrx.group(1)!!.uppercase(),
                customerPhone = null,
                rawMessage = text,
                sender = cleanSender
            )
        }

        return ParsedSms(
            isValid = false,
            provider = "unknown",
            amount = 0.0,
            trxId = "",
            customerPhone = null,
            rawMessage = text,
            sender = cleanSender
        )
    }
}
