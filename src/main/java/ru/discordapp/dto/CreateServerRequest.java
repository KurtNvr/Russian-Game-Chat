package ru.discordapp.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateServerRequest {
    private String name;
    private String description;
    private boolean isPublic = true;
}