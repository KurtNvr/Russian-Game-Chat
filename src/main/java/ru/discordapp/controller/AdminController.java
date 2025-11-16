package ru.discordapp.controller;

import org.hibernate.stat.Statistics;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ru.discordapp.model.Server;
import ru.discordapp.model.User;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

//    @GetMapping("/users")
//    public List<User> getAllUsers() {}
//
//    @GetMapping("/servers")
//    public List<Server> getAllServers() {}
//
//    @PostMapping("/users/{userId}/ban")
//    public void banUser(@PathVariable Long userId) {}
//
//    @GetMapping("/statistics")
//    public Statistics getStatistics() {}
}
