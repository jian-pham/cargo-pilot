package cargopilot.backend.common.tenancy.port;

import cargopilot.backend.common.tenancy.PackageUse;

/**
 * What a company has bought, as far as common and the modules need to know. The catalog module supplies it; asking it
 * would close a circle. It is asked on every request, so the answer comes from memory.
 */
public interface TenantPackages {
    /**
     * The subscription of a company as it is today, whatever the program.
     *
     * @param use FULL, READ_ONLY or ENDED. NOT_IN_PACKAGE when there never was one
     * @param maxUsers the most active users the package allows
     */
    record Subscribed(PackageUse use, int maxUsers) {}

    Subscribed subscriptionOf(String tenant);

    /**
     * NOT_IN_PACKAGE for a company or a program that nobody knows: a mistake closes, it never opens. OFF for one that is turned off.
     * One that every company has without buying it, such as the users, is otherwise FULL, also after the end of a subscription.
     */
    PackageUse useOf(String tenant, String program);
}
