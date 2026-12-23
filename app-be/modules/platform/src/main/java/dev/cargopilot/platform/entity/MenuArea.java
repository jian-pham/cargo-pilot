package dev.cargopilot.platform.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** The first level of the menu, shown as an icon. */
@Entity
@Table(schema = "platform")
public class MenuArea extends MenuEntry {}
