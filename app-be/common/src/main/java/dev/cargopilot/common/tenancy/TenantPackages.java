package dev.cargopilot.common.tenancy;

/**
 * What a company has bought, as far as common and the modules need to know. The catalog module supplies it; asking it
 * would close a circle. It is asked on every request, so the answer comes from memory.
 */
public interface TenantPackages {
    /** NOT_IN_PACKAGE for a company or a program that nobody knows: a mistake closes, it never opens. */
    PackageUse useOf(String tenant, String program);
}
