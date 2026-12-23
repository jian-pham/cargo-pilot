package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.NewPackage;
import dev.cargopilot.catalog.dto.PackageChange;
import dev.cargopilot.catalog.dto.PackageResponse;
import dev.cargopilot.catalog.dto.SoldProgramResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;
import java.util.List;

/** What is sold: programs, and packages of them. Each change is logged. */
public interface PackageService {
    /** Every program that a package may have. Releases add them, not administrators. */
    List<SoldProgramResponse> programs();

    PageResult<PackageResponse> list(PageQuery query);

    PackageResponse get(long id);

    PackageResponse create(NewPackage body);

    /** Refused when {@code body.version()} is no longer the version of the record. */
    PackageResponse update(long id, PackageChange body);
}
