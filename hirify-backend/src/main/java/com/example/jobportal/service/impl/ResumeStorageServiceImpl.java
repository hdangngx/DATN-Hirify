package com.example.jobportal.service.impl;

import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.service.ResumeStorageService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.UUID;

@Service
@SuppressWarnings("null")
public class ResumeStorageServiceImpl implements ResumeStorageService {

    private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;

    private final Path storageDirectory;

    public ResumeStorageServiceImpl(
            @Value("${app.upload.resume-dir:uploads/resumes}")
            String resumeDirectory
    ) {
        try {
            this.storageDirectory = Paths.get(resumeDirectory)
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(this.storageDirectory);
        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Không thể khởi tạo thư mục lưu CV",
                    exception
            );
        }
    }

    @Override
    public String store(MultipartFile file) {
        validate(file);

        String storedFileName = UUID.randomUUID() + ".pdf";
        Path destination = storageDirectory
                .resolve(storedFileName)
                .normalize();

        if (!destination.getParent().equals(storageDirectory)) {
            throw new BadRequestException("Tên file CV không hợp lệ");
        }

        try {
            Files.copy(
                    file.getInputStream(),
                    destination,
                    StandardCopyOption.REPLACE_EXISTING
            );

            return storedFileName;
        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Không thể lưu file CV",
                    exception
            );
        }
    }

    @Override
    public Resource load(String storedFileName) {
        if (storedFileName == null || storedFileName.isBlank()) {
            throw new ResourceNotFoundException(
                    "CV",
                    "file",
                    storedFileName
            );
        }

        try {
            Path filePath = storageDirectory
                    .resolve(storedFileName)
                    .normalize();

            if (!filePath.getParent().equals(storageDirectory)) {
                throw new ResourceNotFoundException(
                        "CV",
                        "file",
                        storedFileName
                );
            }

            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException(
                        "CV",
                        "file",
                        storedFileName
                );
            }

            return resource;
        } catch (MalformedURLException exception) {
            throw new ResourceNotFoundException(
                    "CV",
                    "file",
                    storedFileName
            );
        }
    }

    @Override
    public void delete(String storedFileName) {
        if (storedFileName == null || storedFileName.isBlank()) {
            return;
        }

        try {
            Path filePath = storageDirectory
                    .resolve(storedFileName)
                    .normalize();

            if (filePath.getParent().equals(storageDirectory)) {
                Files.deleteIfExists(filePath);
            }
        } catch (IOException ignored) {
            // Database deletion should not fail only because a local file
            // has already been removed.
        }
    }

    private void validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Vui lòng chọn file CV");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BadRequestException(
                    "CV không được vượt quá 5 MB"
            );
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null
                || !originalName
                        .toLowerCase(Locale.ROOT)
                        .endsWith(".pdf")) {
            throw new BadRequestException(
                    "Hiện tại Hirify chỉ hỗ trợ CV định dạng PDF"
            );
        }

        String contentType = file.getContentType();

        if (contentType != null
                && !contentType.equalsIgnoreCase("application/pdf")) {
            throw new BadRequestException(
                    "File tải lên không phải PDF hợp lệ"
            );
        }
    }
}
