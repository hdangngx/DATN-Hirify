package com.example.jobportal.service;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface CvStorageService {

    String store(MultipartFile file);

    Resource loadAsResource(String filename);

    String getContentType(String filename);

    void deleteByUrl(String fileUrl);
}
