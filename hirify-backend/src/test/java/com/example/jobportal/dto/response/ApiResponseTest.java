package com.example.jobportal.dto.response;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ApiResponseTest {

	@Test
	void successWithDataCreatesSuccessfulResponse() {
		ApiResponse<String> response = ApiResponse.success("data");

		assertThat(response.isSuccess()).isTrue();
		assertThat(response.getData()).isEqualTo("data");
		assertThat(response.getMessage()).isNotBlank();
		assertThat(response.getTimestamp()).isNotNull();
	}

	@Test
	void successWithMessageAndDataPreservesBothValues() {
		ApiResponse<Integer> response = ApiResponse.success("created", 201);

		assertThat(response.isSuccess()).isTrue();
		assertThat(response.getMessage()).isEqualTo("created");
		assertThat(response.getData()).isEqualTo(201);
	}

	@Test
	void errorWithoutDataCreatesFailedResponse() {
		ApiResponse<Object> response = ApiResponse.error("invalid request");

		assertThat(response.isSuccess()).isFalse();
		assertThat(response.getMessage()).isEqualTo("invalid request");
		assertThat(response.getData()).isNull();
		assertThat(response.getTimestamp()).isNotNull();
	}

	@Test
	void errorWithDataPreservesFailureDetails() {
		ApiResponse<String> response = ApiResponse.error("invalid", "details");

		assertThat(response.isSuccess()).isFalse();
		assertThat(response.getMessage()).isEqualTo("invalid");
		assertThat(response.getData()).isEqualTo("details");
	}
}
