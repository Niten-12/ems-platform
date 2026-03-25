package com.ems.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ems.backend.model.Role;
import com.ems.backend.model.User;
import com.ems.backend.model.UserStatus;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    long countByRoleAndStatusNot(Role role, UserStatus status);
}
