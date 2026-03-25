package com.ems.backend.Controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/employee")
public class EmployeeController {

    // 🔐 EMPLOYEE ONLY
    @PreAuthorize("hasRole('EMPLOYEE')")
    @GetMapping("/profile")
    public String getProfile() {
        return "Employee profile data 👨‍💻";
    }
}