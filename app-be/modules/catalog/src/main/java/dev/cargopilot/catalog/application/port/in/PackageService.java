package dev.cargopilot.catalog.application.port.in;

import dev.cargopilot.catalog.application.dto.subscription.NewPackage;
import dev.cargopilot.catalog.application.dto.subscription.PackageChange;
import dev.cargopilot.catalog.application.dto.subscription.PackageChanges;
import dev.cargopilot.catalog.application.dto.subscription.PackageResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import java.util.List;

/** What is sold: packages of programs. Each change is logged. */
public interface PackageService {
    PageResult<PackageResponse> list(PageQuery query);

    PackageResponse get(long id);

    PackageResponse create(NewPackage body);

    /** Refused when {@code body.version()} is no longer the version of the record. */
    PackageResponse update(long id, PackageChange body);

    /** Everything or nothing. Answers the added ones, then the changed ones, each in the order they came. */
    List<PackageResponse> save(PackageChanges body);
}
