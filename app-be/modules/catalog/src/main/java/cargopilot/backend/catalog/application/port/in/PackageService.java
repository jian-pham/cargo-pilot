package cargopilot.backend.catalog.application.port.in;

import cargopilot.backend.catalog.application.dto.subscription.NewPackage;
import cargopilot.backend.catalog.application.dto.subscription.PackageChange;
import cargopilot.backend.catalog.application.dto.subscription.PackageChanges;
import cargopilot.backend.catalog.application.dto.subscription.PackageResponse;
import cargopilot.backend.common.paging.PageQuery;
import cargopilot.backend.common.paging.PageResult;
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
