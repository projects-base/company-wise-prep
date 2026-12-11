package com.companywiseprep.data;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.sql.SQLException;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.jdbc.BadSqlGrammarException;
import org.springframework.jdbc.core.ConnectionCallback;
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

	@Test
	@SuppressWarnings({"unchecked", "rawtypes"})
	void doesNothingOffPostgres() {
		when(jdbc.execute(any(ConnectionCallback.class))).thenReturn(false);

		patch.afterSingletonsInstantiated();

		verify(jdbc, never()).queryForList(anyString(), eq(String.class), any(), any());
		verify(jdbc, never()).execute(anyString());
	}

	@Test
	@SuppressWarnings({"unchecked", "rawtypes"})
	void failedMetadataCallDoesNotStopStartup() {
		when(jdbc.execute(any(ConnectionCallback.class))).thenThrow(new DataAccessResourceFailureException("no connection"));

		assertThatCode(() -> patch.afterSingletonsInstantiated()).doesNotThrowAnyException();
	}

	@Test
	@SuppressWarnings({"unchecked", "rawtypes"})
	void failedDropDoesNotStopStartup() {
		when(jdbc.execute(any(ConnectionCallback.class))).thenReturn(true);
		when(jdbc.queryForList(anyString(), eq(String.class), eq("review_card"), eq("%source_kind%")))
				.thenReturn(List.of("review_card_source_kind_check"));
		doThrow(new BadSqlGrammarException("drop", "ALTER", new SQLException("must be owner"))).when(jdbc)
				.execute(startsWith("ALTER TABLE"));

		assertThatCode(() -> patch.afterSingletonsInstantiated()).doesNotThrowAnyException();
	}
}
