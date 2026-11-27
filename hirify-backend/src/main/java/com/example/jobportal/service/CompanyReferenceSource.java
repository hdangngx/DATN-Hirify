package com.example.jobportal.service;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Trusted independent reference source for company verification (R08).
 * By default, returns an empty set of references and referenceSource = "NONE"
 * so unverified self-declared profiles are never mistakenly treated as externally verified.
 */
public interface CompanyReferenceSource {

    List<VerifiedCompanyReference> findAll();

    String sourceName();

    Instant updatedAt();

    record VerifiedCompanyReference(
            String companyName,
            List<String> officialDomains,
            List<String> brandKeywords,
            String registryCode,
            String sourceLabel
    ) {
        public VerifiedCompanyReference {
            officialDomains = officialDomains == null ? List.of() : List.copyOf(officialDomains);
            brandKeywords = brandKeywords == null ? List.of() : List.copyOf(brandKeywords);
        }
    }

    @Component
    @ConfigurationProperties(prefix = "app.ai.company-verification")
    @Getter
    @Setter
    class ConfiguredCompanyReferenceSource implements CompanyReferenceSource {
        private String sourceName = "NONE";
        private Instant updatedAt = Instant.EPOCH;
        private List<ReferenceProperties> references = new ArrayList<>();

        @Override
        public List<VerifiedCompanyReference> findAll() {
            if (references == null || references.isEmpty()) {
                return List.of();
            }
            return references.stream()
                    .map(ref -> new VerifiedCompanyReference(
                            ref.getCompanyName(),
                            ref.getOfficialDomains(),
                            ref.getBrandKeywords(),
                            ref.getRegistryCode(),
                            ref.getSourceLabel()
                    ))
                    .toList();
        }

        @Override
        public String sourceName() {
            return sourceName == null || sourceName.isBlank() ? "NONE" : sourceName.trim();
        }

        @Override
        public Instant updatedAt() {
            return updatedAt != null ? updatedAt : Instant.EPOCH;
        }

        @Getter
        @Setter
        public static class ReferenceProperties {
            private String companyName;
            private List<String> officialDomains = new ArrayList<>();
            private List<String> brandKeywords = new ArrayList<>();
            private String registryCode;
            private String sourceLabel;
        }
    }
}
