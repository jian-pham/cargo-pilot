package dev.cargopilot.common.tenancy;

/** What a company may do today with one program, by the package it has. */
public enum PackageUse {
    FULL,
    /** The subscription ended a few days ago: reading works and saving does not. */
    READ_ONLY,
    /** The subscription ended longer ago. */
    ENDED,
    NOT_IN_PACKAGE
}
