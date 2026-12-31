package cargopilot.backend.common.repeat.adapter.web;

/** Ends a repeated call before anything of it runs. It carries the first answer as it was sent. */
final class AnsweredBefore extends RuntimeException {
    private final int status;
    private final transient byte[] answer;

    AnsweredBefore(int status, byte[] answer) {
        super("the call was answered before", null, false, false);
        this.status = status;
        this.answer = answer;
    }

    int status() {
        return status;
    }

    byte[] answer() {
        return answer;
    }
}
