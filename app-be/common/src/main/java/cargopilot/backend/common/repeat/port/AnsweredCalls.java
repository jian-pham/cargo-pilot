package cargopilot.backend.common.repeat.port;

import cargopilot.backend.common.repeat.CallKey;
import java.util.function.Supplier;

/** The calls with {@link cargopilot.backend.common.repeat.Once} that were answered, each kept with the records it saved. */
public interface AnsweredCalls {
    /** @param module the name of its schema and of its package */
    public OfModule of(String module);

    /** Those of one module. */
    interface OfModule {
        /** The transaction of the records, which the key is saved in too. */
        <T> T inTransaction(Supplier<T> work);

        /**
         * Waits for a call that is running with the same key.
         *
         * @return false when that one was saved
         */
        boolean begin(CallKey key, byte[] request);

        void finish(CallKey key, int status, byte[] answer);

        Stored find(CallKey key);
    }

    /** @param answer null while the first call has not finished, which only that call can see */
    record Stored(byte[] request, Integer status, byte[] answer) {}
}
