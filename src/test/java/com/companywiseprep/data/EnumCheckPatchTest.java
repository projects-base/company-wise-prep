package com.companywiseprep.data;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

class EnumCheckPatchTest {

	private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
	private final EnumCheckPatch patch = new EnumCheckPatch(jdbc);

	@Test
	void dropsEachCheckFound() {
		when(jdbc.queryForList(anyString(), eq(String.class), eq("review_card"), eq("%source_kind%")))
				.thenReturn(List.of("review_card_source_kind_check", "odd\"name"));

		assertThat(patch.dropChecks("review_card", "source_kind")).isEqualTo(2);

		verify(jdbc).execute("ALTER TABLE review_card DROP CONSTRAINT IF EXISTS \"review_card_source_kind_check\"");
		verify(jdbc).execute("ALTER TABLE review_card DROP CONSTRAINT IF EXISTS \"odd\"\"name\"");
	}

	@Test
	void nothingToDropIsFine() {
		when(jdbc.queryForList(anyString(), eq(String.class), eq("review_card"), eq("%source_kind%"))).thenReturn(List.of());

		assertThat(patch.dropChecks("review_card", "source_kind")).isZero();

		verify(jdbc, never()).execute(anyString());
	}
}
