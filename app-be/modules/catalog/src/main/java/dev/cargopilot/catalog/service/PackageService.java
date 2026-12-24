package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.NewPackage;
import dev.cargopilot.catalog.dto.PackageChange;
import dev.cargopilot.catalog.dto.PackageResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;

/** What is sold: packages of programs. Each change is logged. */
public interface PackageService {
    PageResult<PackageResponse> list(PageQuery query);

    PackageResponse get(long id);

    PackageResponse create(NewPackage body);

    /** Refused when {@code body.version()} is no longer the version of the record. */
    PackageResponse update(long id, PackageChange body);
}
