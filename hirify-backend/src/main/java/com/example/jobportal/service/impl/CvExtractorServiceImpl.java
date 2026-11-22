package com.example.jobportal.service.impl;

import com.example.jobportal.service.CvExtractorService;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.tika.Tika;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.text.Normalizer;

@Slf4j
@Service
public class CvExtractorServiceImpl implements CvExtractorService {

    private final Tika tika = new Tika();

    @Override
    public String extractText(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return "";
        }
        try (InputStream is = file.getInputStream()) {
            return extractText(is, file.getOriginalFilename());
        } catch (Exception e) {
            log.error("[CV Extractor] Lỗi khi đọc file CV: {}", e.getMessage());
            return "";
        }
    }

    @Override
    public String extractText(InputStream inputStream, String originalFilename) {
        if (inputStream == null) {
            return "";
        }

        boolean isPdf = originalFilename != null && originalFilename.toLowerCase().endsWith(".pdf");

        // 1. TỐI ƯU SIÊU TỐC: Dùng trực tiếp Apache PDFBox cho định dạng PDF (Nhanh gấp 5-10 lần Apache Tika)
        byte[] fileBytes = null;
        try {
            fileBytes = inputStream.readAllBytes();
        } catch (Exception e) {
            log.error("[CV Extractor] Không thể đọc bytes từ luồng tệp: {}", e.getMessage());
            return "";
        }

        if (isPdf) {
            try (PDDocument document = PDDocument.load(fileBytes)) {
                PDFTextStripper stripper = new PDFTextStripper();
                stripper.setSortByPosition(true);
                String pdfText = stripper.getText(document);
                if (pdfText != null && !pdfText.isBlank()) {
                    return normalizeText(pdfText);
                }
            } catch (Exception pdfEx) {
                log.warn("[CV Extractor] Trích xuất bằng PDFBox chưa thành công, tự động chuyển sang Apache Tika dự phòng: {}",
                        pdfEx.getMessage());
            }
        }

        // 2. FALLBACK: Dùng Apache Tika dự phòng cho các định dạng khác hoặc khi PDFBox cần hỗ trợ
        try {
            String rawText = tika.parseToString(new java.io.ByteArrayInputStream(fileBytes));
            return normalizeText(rawText);
        } catch (Exception e) {
            log.error("[CV Extractor] Lỗi khi trích xuất văn bản từ tệp CV qua Tika: {}", e.getMessage());
            return "";
        }
    }

    /**
     * TỐI ƯU HÓA TIỀN XỬ LÝ VĂN BẢN CV (MỤC 2.3):
     * - Chuẩn hóa font/mã Unicode tiếng Việt về chuẩn NFC (khắc phục lỗi NFD).
     * - Loại bỏ ký tự điều khiển ẩn ASCII rác (ngoại trừ \n, \r, \t).
     * - Loại bỏ ký tự Zero-width (\u200B, \u200C, \u200D, \uFEFF) và Non-breaking space (\u00A0).
     * - Gộp khoảng trắng lặp và dòng trống dư thừa giúp tiết kiệm token.
     */
    private String normalizeText(String text) {
        if (text == null || text.isBlank()) {
            return "";
        }

        // 1. Chuẩn hóa bảng mã Unicode tiếng Việt về chuẩn dựng sẵn NFC
        String normalized = Normalizer.normalize(text, Normalizer.Form.NFC);

        // 2. Loại bỏ các ký tự ẩn nguy hiểm: Zero-width space, Zero-width non-joiner, BOM
        normalized = normalized.replaceAll("[\u200B\u200C\u200D\uFEFF]", "");

        // 3. Thay thế khoảng trắng đặc biệt (Non-breaking space \u00A0) thành khoảng trắng thường
        normalized = normalized.replace('\u00A0', ' ');

        // 4. Loại bỏ các ký tự điều khiển ẩn ASCII (Control characters) ngoại trừ xuống dòng (\r, \n) và tab (\t)
        normalized = normalized.replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", "");

        // 5. Gộp nhiều khoảng trắng và dấu tab liên tiếp trên cùng 1 dòng thành 1 khoảng trắng duy nhất
        normalized = normalized.replaceAll("[ \\t]+", " ");

        // 6. Xóa khoảng trắng thừa ở đầu và cuối mỗi dòng
        normalized = normalized.replaceAll("(?m)^[ \\t]+|[ \\t]+$", "");

        // 7. Gộp từ 3 dòng trống liên tiếp trở lên thành 2 dòng trống để giữ phân tách đoạn mà không tốn token
        normalized = normalized.replaceAll("(\\r?\\n){3,}", "\n\n");

        return normalized.trim();
    }
}