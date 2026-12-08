package com.assistive.backend.config;

import com.assistive.backend.entity.SysRole;
import com.assistive.backend.entity.SysUser;
import com.assistive.backend.entity.SysUserRole;
import com.assistive.backend.mapper.SysRoleMapper;
import com.assistive.backend.mapper.SysUserMapper;
import com.assistive.backend.mapper.SysUserRoleMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@Order(0)
public class DeviceUserInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DeviceUserInitializer.class);

    private final JdbcClient jdbc;
    private final DeviceProperties device;
    private final SysUserMapper users;
    private final SysRoleMapper roles;
    private final SysUserRoleMapper userRoles;
    private final PasswordEncoder passwords;

    public DeviceUserInitializer(JdbcClient jdbc, DeviceProperties device, SysUserMapper users, SysRoleMapper roles,
                                 SysUserRoleMapper userRoles, PasswordEncoder passwords) {
        this.jdbc = jdbc;
        this.device = device;
        this.users = users;
        this.roles = roles;
        this.userRoles = userRoles;
        this.passwords = passwords;
    }

    @Override
    public void run(ApplicationArguments args) {
        ensureColumn("ALTER TABLE practice_item ADD COLUMN asr_text VARCHAR(255) NULL");
        ensureColumn("ALTER TABLE practice_item ADD COLUMN source VARCHAR(16) NOT NULL DEFAULT 'WEB'");
        ensureColumn("ALTER TABLE practice_item ADD COLUMN repeat_count INT NOT NULL DEFAULT 0");
        ensureColumn("ALTER TABLE practice_item ADD COLUMN pause_ms BIGINT NULL");
        ensureColumn("ALTER TABLE practice_item ADD COLUMN response_ms BIGINT NULL");
        if (device.getToken() == null || device.getToken().isBlank()) {
            return;
        }
        String username = device.getUsername() == null || device.getUsername().isBlank()
                ? "device-demo" : device.getUsername().strip();
        if (users.selectByUsername(username) != null) {
            return;
        }
        SysRole role = roles.selectRoleByCode("USER");
        if (role == null) {
            throw new IllegalStateException("缺少 USER 角色，无法创建听写演示账号");
        }
        String rawPassword = device.getPassword() == null || device.getPassword().isBlank()
                ? UUID.randomUUID().toString() : device.getPassword();
        SysUser user = new SysUser();
        user.setUsername(username);
        user.setPassword(passwords.encode(rawPassword));
        user.setNickname("听写演示");
        user.setPhone("");
        user.setEmail("");
        user.setStatus(1);
        users.insert(user);
        SysUserRole link = new SysUserRole();
        link.setUserId(user.getId());
        link.setRoleId(role.getId());
        userRoles.insert(link);
        if (device.getPassword() == null || device.getPassword().isBlank()) {
            log.info("已创建听写演示账号 {}。未设置 ASSISTIVE_DEVICE_USER_PASSWORD，网页无法用密码登录该账号。", username);
        } else {
            log.info("已创建听写演示账号 {}。", username);
        }
    }

    private void ensureColumn(String sql) {
        try {
            jdbc.sql(sql).update();
        } catch (DataAccessException ex) {
            String message = ex.getMostSpecificCause().getMessage();
            if (message != null && message.toLowerCase().contains("duplicate")) {
                return;
            }
            throw ex;
        }
    }
}
