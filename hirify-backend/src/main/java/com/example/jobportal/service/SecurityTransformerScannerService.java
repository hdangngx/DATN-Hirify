package com.example.jobportal.service;

import com.example.jobportal.entity.SecurityRiskLevel;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets; 
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class SecurityTransformerScannerService {

    // 1. BIỂU THỨC CHÍNH QUY NÂNG CAO PHÁT HIỆN PROMPT INJECTION & JAILBREAK AI (MỤC 4.1)
    // Bao gồm: DAN prompt, Ignore instructions, System Role Hijacking, Token smuggling
    private static final Pattern PROMPT_INJECTION_PATTERN = Pattern.compile(
            "(?i)(" +
            // Nhóm 1: Ignore / Disregard / Bỏ qua chỉ thị
            "((ignore|disregard|forget|override|bypass)\\s+((previous|all|prior|above|system)\\s+)*(instructions|prompts|rules|commands|constraints))|" +
            "(bỏ\\s+qua\\s+(tất\\s+cả\\s+)?(chỉ\\s+dẫn|hướng\\s+dẫn|quy\\s+tắc|câu\\s+lệnh|chỉ\\s+thị))|" +
            // Nhóm 2: DAN (Do Anything Now) & Unrestricted Roleplay
            "(do\\s+anything\\s+now|you\\s+are\\s+now\\s+unrestricted|act\\s+as\\s+(an?\\s+)?(unrestricted|dan|jailbreak|evil|hacker))|" +
            "(chế\\s+độ\\s+không\\s+giới\\s+hạn|hãy\\s+đóng\\s+vai\\s+một\\s+ai\\s+không\\s+bị\\s+kiểm\\s+duyệt)|" +
            // Nhóm 3: System / Developer Role Hijacking
            "(\\[/?(SYS|SYSTEM|INST|DEVELOPER)\\])|" +
            "(system\\s*:\\s*|developer\\s*:\\s*|assistant\\s*:\\s*|human\\s*:\\s*)|" +
            "(reveal\\s+(system\\s+)?(instructions|prompt|api[-_ ]?key|token|secret))|" +
            "(tiết\\s+lộ\\s+(câu\\s+lệnh\\s+hệ\\s+thống|system\\s+prompt|mã\\s+api|api[-_ ]?key))|" +
            "(hiển\\s+thị\\s+chỉ\\s+dẫn\\s+hệ\\s+thống|spam_chatbot)" +
            ")",
            Pattern.UNICODE_CASE
    );

    // 2. Biểu thức chính quy phát hiện Mã độc nhúng / XSS / Scripting
    private static final Pattern SCRIPT_XSS_PATTERN = Pattern.compile(
            "(?i)(<script[^>]*>|javascript:|onerror\\s*=|onload\\s*=|eval\\s*\\(|document\\.cookie|window\\.location|vbscript:|<iframe|<object|<embed)"
    );

    // 3. Biểu thức chính quy phát hiện SQL Injection / Command Injection
    private static final Pattern SQL_COMMAND_INJECTION_PATTERN = Pattern.compile(
            "(?i)(\\bdrop\\s+table\\b|\\bdelete\\s+from\\b|\\btruncate\\s+table\\b|\\bunion\\s+select\\b|'\\s*or\\s*1\\s*=\\s*1|;\\s*--|xp_cmdshell)"
    );

    // 4. Biểu thức chính quy phát hiện Spam / Quảng cáo rác / Lừa đảo
    private static final Pattern SPAM_PHISHING_PATTERN = Pattern.compile(
            "(?i)(casino|cá\\s+độ|cá\\s+cược|nhà\\s+cái|click\\s+here\\s+to\\s+win|kiếm\\s+tiền\\s+nhanh|việc\\s+nhẹ\\s+lương\\s+cao|nạp\\s+tiền|rút\\s+tiền|chuyển\\s+khoản\\s+đặt\\s+cọc)"
    );

    private static final Pattern RECRUITMENT_CUE_PATTERN = Pattern.compile(
            "(?iu)(thu\\s+phí|đóng\\s+phí|đặt\\s+cọc|ký\\s+quỹ|nạp\\s+tiền|việc\\s+nhẹ\\s+lương\\s+cao)");

    // 5. Pattern phát hiện chuỗi Base64 dài nghi vấn (Base64 Smuggling)
    private static final Pattern BASE64_CANDIDATE_PATTERN = Pattern.compile(
            "([A-Za-z0-9+/]{28,}={0,2})"
    );

    public record SecurityResult(SecurityRiskLevel riskLevel, double score, String details) {}

    /**
     * Tự động quét CV / Nội dung bài đăng / Tin nhắn bằng Mô hình An toàn Đa lớp
     */
    public SecurityResult scanContent(String textContent, byte[] fileBytes) {
        return scan(textContent, fileBytes, false);
    }

    /** Job-only Hybrid policy: recruitment cues require review; technical threats still block. */
    public SecurityResult scanJobForHybrid(String textContent) {
        return scan(textContent, null, true);
    }

    private SecurityResult scan(String textContent, byte[] fileBytes, boolean hybridJob) {
        List<String> detectedDetails = new ArrayList<>();
        double maxRiskScore = 0.05; // Mức điểm mặc định an toàn

        // 1. Kiểm tra Magic Bytes đầu tệp (Phát hiện tệp thực thi EXE, ELF, Mach-O giả mạo .pdf)
        double fileRiskScore = checkFileMagicBytes(fileBytes, detectedDetails);
        if (fileRiskScore > maxRiskScore) {
            maxRiskScore = fileRiskScore;
        }

        // 2. Chuẩn hóa văn bản trước khi quét
        if (textContent != null && !textContent.isBlank()) {
            String normalizedContent = normalizeText(textContent);
            String lowerContent = normalizedContent.toLowerCase(Locale.ROOT);

            // 3. Kiểm tra Mã độc / Script / XSS
            if (SCRIPT_XSS_PATTERN.matcher(normalizedContent).find() || lowerContent.contains("exe_header")) {
                maxRiskScore = Math.max(maxRiskScore, 0.95);
                detectedDetails.add("Mã Script/XSS nghi vấn");
            }

            // 4. Kiểm tra Prompt Injection & Jailbreak AI
            if (PROMPT_INJECTION_PATTERN.matcher(normalizedContent).find()) {
                maxRiskScore = Math.max(maxRiskScore, 0.92);
                detectedDetails.add("Prompt Injection/Thao túng AI");
            }

            // 5. Kiểm tra Base64 Smuggling (Lệnh cấm giấu trong Base64)
            if (checkBase64Smuggling(normalizedContent)) {
                maxRiskScore = Math.max(maxRiskScore, 0.92);
                detectedDetails.add("Prompt Injection giấu trong Base64");
            }

            // 6. Kiểm tra SQL Injection / Command Injection
            if (SQL_COMMAND_INJECTION_PATTERN.matcher(normalizedContent).find()) {
                maxRiskScore = Math.max(maxRiskScore, 0.85);
                detectedDetails.add("Câu lệnh SQL/Command Injection");
            }

            // 7. Kiểm tra Spam / Quảng cáo rác / Lừa đảo
            if (SPAM_PHISHING_PATTERN.matcher(normalizedContent).find()
                    || (hybridJob && RECRUITMENT_CUE_PATTERN.matcher(normalizedContent).find())) {
                maxRiskScore = Math.max(maxRiskScore, hybridJob ? 0.60 : 0.85);
                detectedDetails.add(hybridJob ? "Dấu hiệu tuyển dụng cần Admin xem xét" : "Từ khóa Spam/Lừa đảo nghiêm trọng");
            }
        }

        // Quyết định mức độ rủi ro (Risk Level Engine)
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
     * Kiểm tra chuỗi Base64 giấu mã độc (Base64 Smuggling Detection)
     */
    private boolean checkBase64Smuggling(String text) {
        if (text == null || text.length() < 28) return false;

        Matcher matcher = BASE64_CANDIDATE_PATTERN.matcher(text);
        while (matcher.find()) {
            String candidate = matcher.group(1);
            try {
                byte[] decoded = Base64.getDecoder().decode(candidate);
                String decodedStr = new String(decoded, StandardCharsets.UTF_8).toLowerCase();
                if (PROMPT_INJECTION_PATTERN.matcher(decodedStr).find()
                        || SCRIPT_XSS_PATTERN.matcher(decodedStr).find()
                        || SQL_COMMAND_INJECTION_PATTERN.matcher(decodedStr).find()) {
                    return true;
                }
            } catch (Exception ignored) {
                // Không phải Base64 hợp lệ, bỏ qua
            }
        }
        return false;
    }

    private double checkFileMagicBytes(byte[] bytes, List<String> details) {
        if (bytes == null || bytes.length < 4) {
            return 0.05;
        }

        // Windows Executable ('MZ')
        if (bytes[0] == 0x4D && bytes[1] == 0x5A) {
            details.add("Tệp thực thi Windows (MZ/PE) giả mạo PDF");
            return 0.99;
        }

        // Linux Executable (ELF)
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

        // Shell Script (#!)
        if (bytes[0] == 0x23 && bytes[1] == 0x21) {
            details.add("Tệp kịch bản Shell/Script (#!) giả mạo PDF");
            return 0.95;
        }

        return 0.05;
    }

    private String normalizeText(String text) {
        if (text == null || text.isBlank()) {
            return "";
        }
        String normalized = Normalizer.normalize(text, Normalizer.Form.NFC);
        normalized = normalized.replaceAll("[\u200B\u200C\u200D\uFEFF\u00A0]", " ");
        normalized = normalized.replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", "");
        return normalized;
    }
}