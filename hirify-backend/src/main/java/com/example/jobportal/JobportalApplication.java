package com.example.jobportal;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;

@SpringBootApplication
public class JobportalApplication {
    static {
        System.setProperty("file.encoding", "UTF-8");
        System.setProperty("console.encoding", "UTF-8");
        try {
            System.setOut(new PrintStream(System.out, true, StandardCharsets.UTF_8));
            System.setErr(new PrintStream(System.err, true, StandardCharsets.UTF_8));
        } catch (Exception ignored) {}
    }

    public static void main(String[] args) {
        SpringApplication.run(JobportalApplication.class, args);
    }
}