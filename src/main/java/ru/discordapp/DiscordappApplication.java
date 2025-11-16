package ru.discordapp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class DiscordappApplication {

    public static void main(String[] args) {
        SpringApplication.run(DiscordappApplication.class, args);
    }
}