package com.example.jobportal.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;

@SuppressWarnings("null")
class JwtTokenProviderTest {

	private static final String SECRET = "a-very-long-secret-key-for-jwt-tests-1234567890";
	private JwtTokenProvider provider;

	@BeforeEach
	void setUp() {
		provider = new JwtTokenProvider();
		ReflectionTestUtils.setField(provider, "jwtSecret", SECRET);
		ReflectionTestUtils.setField(provider, "jwtExpirationInMs", 60_000L);
	}

	@Test
	void generatesAndReadsUserId() {
		String token = provider.generateToken(42L);

		assertThat(provider.getUserIdFromJWT(token)).isEqualTo(42L);
		assertThat(provider.validateToken(token)).isTrue();
	}

	@Test
	void rejectsTokenSignedWithAnotherKey() {
		String token = Jwts.builder()
				.setSubject("42")
				.setIssuedAt(new Date())
				.setExpiration(new Date(System.currentTimeMillis() + 60_000L))
				.signWith(Keys.hmacShaKeyFor("another-very-long-secret-key-for-jwt-tests".getBytes(StandardCharsets.UTF_8)), SignatureAlgorithm.HS256)
				.compact();

		assertThat(provider.validateToken(token)).isFalse();
	}

	@Test
	void rejectsExpiredToken() {
		String token = Jwts.builder()
				.setSubject("42")
				.setIssuedAt(new Date(System.currentTimeMillis() - 120_000L))
				.setExpiration(new Date(System.currentTimeMillis() - 60_000L))
				.signWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8)), SignatureAlgorithm.HS256)
				.compact();

		assertThat(provider.validateToken(token)).isFalse();
	}

	@Test
	void rejectsMalformedToken() {
		assertThat(provider.validateToken("not-a-jwt")).isFalse();
	}
}
