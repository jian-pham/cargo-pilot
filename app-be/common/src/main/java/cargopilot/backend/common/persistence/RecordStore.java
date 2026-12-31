package cargopilot.backend.common.persistence;

import java.util.List;
import java.util.Optional;

/**
 * What the application asks of any store of records, without knowing what keeps them (ADR 0037). The port of a record extends this with its own
 * questions, and its repository implements both. The signatures are those of Spring Data, so a repository has nothing to write for them.
 */
public interface RecordStore<T, ID> {
    <S extends T> S save(S record);

    /** Also asks the database at once, so its refusal comes now, and the record carries its new version. */
    <S extends T> S saveAndFlush(S record);

    <S extends T> List<S> saveAllAndFlush(Iterable<S> records);

    void flush();

    Optional<T> findById(ID id);

    List<T> findAll();

    List<T> findAllById(Iterable<ID> ids);

    long count();

    void delete(T record);

    void deleteAll(Iterable<? extends T> records);
}
