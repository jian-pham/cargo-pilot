package cargopilot.backend.catalog.application.service.copy;

import cargopilot.backend.catalog.domain.model.Program;
import cargopilot.backend.catalog.domain.model.Subscription;
import cargopilot.backend.common.tenancy.PackageUse;
import java.time.LocalDate;
import java.util.Set;
import java.util.stream.Collectors;

/** One subscription of a company, with what its package allows. */
record Period(LocalDate startsOn, LocalDate endsOn, Set<String> programs, int maxUsers) {
    private static final int READ_ONLY_DAYS = 14;

    static Period of(Subscription s) {
        return new Period(s.getStartsOn(), s.getEndsOn(), s.getSubscribed().getPrograms().stream().map(Program::getCode).collect(Collectors.toUnmodifiableSet()),
                s.getSubscribed().getMaxUsers());
    }

    private boolean isOver(LocalDate day) {
        return endsOn != null && endsOn.isBefore(day);
    }

    /** Of one that has begun. */
    PackageUse useOn(LocalDate today) {
        if (isOver(today.minusDays(READ_ONLY_DAYS))) {
            return PackageUse.ENDED;
        }
        return isOver(today) ? PackageUse.READ_ONLY : PackageUse.FULL;
    }
}
