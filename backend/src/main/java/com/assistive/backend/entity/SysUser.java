package com.assistive.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@TableName("sys_user")
public class SysUser {

    @TableId(value = "id",type = IdType.AUTO)
    private Long id;
    private String username;

    /** 密码哈希：仅用于内部校验，任何情况下都不允许序列化返回给前端 */
    @JsonIgnore
    private String password;

    private String nickname;

    private String phone;

    private String email;

    private Integer status;

    private LocalDateTime createTime;

    private LocalDateTime updateTime;

}
