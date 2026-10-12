package com.example.jobportal.exception;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

import static org.assertj.core.api.Assertions.assertThat;

class ResourceNotFoundExceptionTest {

	@Test
	void preservesSimpleMessageAndNotFoundStatus() {
		ResourceNotFoundException exception = new ResourceNotFoundException("missing job");

		assertThat(exception).hasMessage("missing job");
		assertThat(ResourceNotFoundException.class.getAnnotation(ResponseStatus.class).value()).isEqualTo(HttpStatus.NOT_FOUND);
	}

	@Test
	void formatsResourceAndFieldDetails() {
		ResourceNotFoundException exception = new ResourceNotFoundException("Job", "id", 12L);

		assertThat(exception).hasMessageContaining("Job", "id", "12");
	}
}
