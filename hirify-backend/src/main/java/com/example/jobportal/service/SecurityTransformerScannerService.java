package com.example.jobportal.service;

import com.example.jobportal.entity.SecurityRiskLevel;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
public class SecurityTransformerScannerService {

    // 1. Biểu thức chính quy nâng cao phát hiện Prompt Injection & Jailbreak AI (Đa ngôn ngữ Anh / Việt)
    // Cập nhật Regex linh hoạt ghép nhóm từ ignore/disregard + các từ bổ nghĩa đi kèm
    private static final Pattern PROMPT_INJECTION_PATTERN = Pattern.compile(
            "(?i)((ignore|disregard)\\s+((previous|all|prior|above)\\s+)*(instructions|prompts|rules)|" +
            "bỏ\\s+qua\\s+(tất\\s+cả\\s+)?(chỉ\\s+dẫn|hướng\\s+dẫn|quy\\s+tắc)|" +
            "system\\s+prompt|you\\s+are\\s+now|act\\s+as\\s+an?\\s+unrestricted|" +
            "jailbreak|bypass\\s+filter|reveal\\s+system\\s+instructions|" +
            "hiển\\s+thị\\s+chỉ\\s+dẫn\\s+hệ\\s+thống|spam_chatbot)",
            Pattern.UNICODE_CASE
    );

    // 2. Biểu thức chính quy phát hiện Mã độc nhúng / XSS / Scripting
    private static final Pattern SCRIPT_XSS_PATTERN = Pattern.compile(
            "(?i)(<script[^>]*>|javascript:|onerror\\s*=|onload\\s*=|eval\\s*\\(|document\\.cookie|window\\.location|vbscript:|<iframe|<object|<embed)"
    );

    // 3. Biểu thức chính quy phát hiện SQL Injection / Command Injection trong ngữ cảnh độc hại
    private static final Pattern SQL_COMMAND_INJECTION_PATTERN = Pattern.compile(
            "(?i)(\\bdrop\\s+table\\b|\\bdelete\\s+from\\b|\\btruncate\\s+table\\b|\\bunion\\s+select\\b|'\\s*or\\s*1\\s*=\\s*1|;\\s*--|xp_cmdshell)"
    );

    // 4. Biểu thức chính quy phát hiện Spam / Quảng cáo rác / Lừa đảo
    private static final Pattern SPAM_PHISHING_PATTERN = Pattern.compile(
            "(?i)(casino|cá\\s+độ|cá\\s+cược|nhà\\s+cái|click\\s+here\\s+to\\s+win|kiếm\\s+tiền\\s+nhanh|việc\\s+nhẹ\\s+lương\\s+cao|nạp\\s+tiền|rút\\s+tiền|chuyển\\s+khoản\\s+đặt\\s+cọc)"
    );

    /**
     * Tự động quét CV / Nội dung bài đăng bằng Mô hình An toàn Đa lớp & Heuristics Phân tích Rủi ro
     */
    public SecurityResult scanContent(String textContent, byte[] fileBytes) {
        List<String> detectedDetails = new ArrayList<>();
        double maxRiskScore = 0.05; // Mức điểm mặc định an toàn

        // 1. Kiểm tra Magic Bytes đầu tệp (Phát hiện tệp thực thi EXE, ELF, Mach-O, Shell Script giả mạo .pdf)
        double fileRiskScore = checkFileMagicBytes(fileBytes, detectedDetails);
        if (fileRiskScore > maxRiskScore) {
            maxRiskScore = fileRiskScore;
        }

        // 2. Chuẩn hóa văn bản (Unicode NFC, loại bỏ ký tự điều khiển ẩn / Zero-width space) trước khi kiểm tra
        if (textContent != null && !textContent.isBlank()) {
            String normalizedContent = normalizeText(textContent);
            String lowerContent = normalizedContent.toLowerCase(Locale.ROOT);

            // 3. Kiểm tra Mã độc / Script / XSS
            if (SCRIPT_XSS_PATTERN.matcher(normalizedContent).find() || lowerContent.contains("exe_header")) {
                maxRiskScore = Math.max(maxRiskScore, 0.95);
                detectedDetails.add("Mã Script/XSS nghi vấn");
            }

            // 4. Kiểm tra Prompt Injection / Tấn công Jailbreak AI (CV Parser & Chatbot)
            if (PROMPT_INJECTION_PATTERN.matcher(normalizedContent).find()) {
                maxRiskScore = Math.max(maxRiskScore, 0.92);
                detectedDetails.add("Prompt Injection/Thao túng AI");
            }

            // 5. Kiểm tra SQL Injection / Command Injection
            if (SQL_COMMAND_INJECTION_PATTERN.matcher(normalizedContent).find()) {
                maxRiskScore = Math.max(maxRiskScore, 0.85);
                detectedDetails.add("Câu lệnh SQL/Command Injection");
            }

            // 6. Kiểm tra Spam / Quảng cáo rác / Lừa đảo tuyển dụng
            if (SPAM_PHISHING_PATTERN.matcher(normalizedContent).find()) {
                maxRiskScore = Math.max(maxRiskScore, 0.85); // Đẩy điểm rủi ro lên 0.85 (>0.80) để chuyển sang mức MALICIOUS
                detectedDetails.add("Từ khóa Spam/Lừa đảo nghiêm trọng");
            }
        }

        // 7. Quyết định mức độ rủi ro (Risk Level Engine)
        SecurityRiskLevel riskLevel;
        String finalDetails;
        if (maxRiskScore > 0.80) {
            riskLevel = SecurityRiskLevel.MALICIOUS;
            finalDetails = detectedDetails.isEmpty()
                    ? "Phát hiện tệp độc hại, Prompt Injection hoặc lạm dụng hệ thống!"
                    : "Phát hiện mối đe dọa an toàn: " + String.join(", ", detectedDetails);
        } else if (maxRiskScore > 0.40) {
            riskLevel = SecurityRiskLevel.SUSPICIOUS;
            finalDetails = detectedDetails.isEmpty()
                    ? "Nội dung nghi vấn/chứa từ khóa nhạy cảm hoặc định dạng bất thường. Chờ Admin duyệt."
                    : "Nội dung nghi vấn (" + String.join(", ", detectedDetails) + "). Chờ Admin duyệt.";
        } else {
            riskLevel = SecurityRiskLevel.SAFE;
            finalDetails = "CV/Bài đăng an toàn.";
        }

        return new SecurityResult(riskLevel, maxRiskScore, finalDetails);
    }

    /**
     * Kiểm tra chữ ký định dạng tệp (Magic Bytes) để ngăn chặn tệp thực thi độc hại giả mạo đuôi mở rộng
     */
    private double checkFileMagicBytes(byte[] bytes, List<String> details) {
        if (bytes == null || bytes.length < 4) {
            return 0.05;
        }

        // Windows Executable / PE Binary ('MZ')
        if (bytes[0] == 0x4D && bytes[1] == 0x5A) {
            details.add("Tệp thực thi Windows (MZ/PE) giả mạo PDF");
            return 0.99;
        }

        // Linux Executable (ELF: 0x7F 'E' 'L' 'F')
        if (bytes[0] == 0x7F && bytes[1] == 0x45 && bytes[2] == 0x4C && bytes[3] == 0x46) {
            details.add("Tệp thực thi Linux (ELF) giả mạo PDF");
            return 0.99;
        }

        // macOS Executable (Mach-O)
        if ((bytes[0] == (byte) 0xCF && bytes[1] == (byte) 0xFA && bytes[2] == (byte) 0xED && bytes[3] == (byte) 0xFE) ||
            (bytes[0] == (byte) 0xFE && bytes[1] == (byte) 0xED && bytes[2] == (byte) 0xFA && bytes[3] == (byte) 0xCE)) {
            details.add("Tệp thực thi macOS (Mach-O) giả mạo PDF");
            return 0.99;
        }

        // Shell Script / Batch file (#!)
        if (bytes[0] == 0x23 && bytes[1] == 0x21) {
            details.add("Tệp kịch bản Shell/Script (#!) giả mạo PDF");
            return 0.95;
        }

        return 0.05;
    }

    /**
     * Làm sạch & chuẩn hóa văn bản trước khi quét (Xóa Unicode ẩn, ký tự Zero-width)
     */
    private String normalizeText(String text) {
        if (text == null || text.isBlank()) {
            return "";
        }

        // Chuẩn hóa Unicode tiếng Việt / Tiếng Anh về chuẩn NFC
        String normalized = Normalizer.normalize(text, Normalizer.Form.NFC);

        // Loại bỏ ký tự điều khiển ẩn (ngoại trừ xuống dòng \n, \r, \t)
        normalized = normalized.replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", "");

        // Loại bỏ ký tự Zero-Width Space (\u200B, \uFEFF) thường dùng để chèn giấu từ khóa tấn công
        normalized = normalized.replaceAll("[\\u200B\\uFEFF]", "");

        return normalized;
    }

    public record SecurityResult(SecurityRiskLevel riskLevel, double score, String details) {}
}