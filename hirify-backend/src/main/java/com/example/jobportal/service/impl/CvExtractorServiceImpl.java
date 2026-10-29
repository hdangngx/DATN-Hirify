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

        String originalFilename = file.getOriginalFilename();
        boolean isPdf = (originalFilename != null && originalFilename.toLowerCase().endsWith(".pdf"))
                || "application/pdf".equalsIgnoreCase(file.getContentType());

        // 1. TỐI ƯU SIÊU TỐC: Dùng trực tiếp Apache PDFBox cho định dạng PDF (Nhanh gấp 5-10 lần Apache Tika)
        if (isPdf) {
            try (InputStream inputStream = file.getInputStream();
                 PDDocument document = PDDocument.load(inputStream)) {

                PDFTextStripper stripper = new PDFTextStripper();
                stripper.setSortByPosition(true);
                String pdfText = stripper.getText(document);

                if (pdfText != null && !pdfText.isBlank()) {
                    return normalizeText(pdfText);
                }
            } catch (Exception pdfEx) {
                log.warn("Trích xuất bằng PDFBox chưa thành công, tự động chuyển sang Apache Tika dự phòng: {}", pdfEx.getMessage());
            }
        }

        // 2. FALLBACK: Dùng Apache Tika dự phòng cho các định dạng khác hoặc khi PDFBox cần hỗ trợ
        try (InputStream inputStream = file.getInputStream()) {
            String rawText = tika.parseToString(inputStream);
            return normalizeText(rawText);
        } catch (Exception e) {
            log.error("Lỗi khi trích xuất văn bản từ tệp CV: {}", e.getMessage());
            return "";
        }
    }

    /**
     * 1.2. Làm sạch văn bản (Text Normalization):
     * - Loại bỏ ký tự đặc biệt/ký tự điều khiển không hợp lệ.
     * - Chuẩn hóa khoảng trắng thừa và dòng trống lặp lại.
     * - Chuẩn hóa font/mã Unicode tiếng Việt & tiếng Anh về dạng NFC.
     */
    private String normalizeText(String text) {
        if (text == null || text.isBlank()) {
            return "";
        }

        // 1. Chuẩn hóa Font & Mã Unicode tiếng Việt / tiếng Anh về dạng chuẩn NFC (tránh lỗi tổ hợp NFD/Unicode dựng sẵn)
        String normalized = Normalizer.normalize(text, Normalizer.Form.NFC);

        // 2. Loại bỏ các ký tự điều khiển ẩn (Control characters / non-printable) ngoại trừ xuống dòng (\n, \r) và tab (\t)
        normalized = normalized.replaceAll("[\\p{Cntrl}&&[^\\r\\n\\t]]", "");

        // 3. Thay thế các dạng khoảng trắng lặp lại hoặc khoảng trắng đặc biệt (Non-breaking space \u00A0, Zero-width space \u200B) thành 1 khoảng trắng chuẩn
        normalized = normalized.replaceAll("[\\s\\u00A0\\u200B]+", " ");

        // 4. Loại bỏ khoảng trắng thừa ở đầu/cuối mỗi dòng và gộp dòng trống dư thừa
        normalized = normalized.replaceAll("(?m)^[ \\t]+|[ \\t]+$", "");
        normalized = normalized.replaceAll("(\\r?\\n){3,}", "\n\n");

        return normalized.trim();
    }
}