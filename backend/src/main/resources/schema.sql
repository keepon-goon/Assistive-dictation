CREATE TABLE IF NOT EXISTS sys_user (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(64) NOT NULL UNIQUE,
    password VARCHAR(100) NOT NULL,
    nickname VARCHAR(64) NOT NULL,
    phone VARCHAR(32) NOT NULL DEFAULT '',
    email VARCHAR(254) NOT NULL DEFAULT '',
    status TINYINT NOT NULL DEFAULT 1,
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS sys_role (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    role_name VARCHAR(64) NOT NULL,
    role_code VARCHAR(32) NOT NULL UNIQUE,
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS sys_user_role (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    UNIQUE KEY uk_user_role (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES sys_user(id),
    FOREIGN KEY (role_id) REFERENCES sys_role(id)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS practice_unit (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(80) NOT NULL,
    description VARCHAR(255) NOT NULL,
    sort_order INT NOT NULL
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS practice_word (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    unit_id BIGINT NOT NULL,
    spelling VARCHAR(64) NOT NULL,
    meaning VARCHAR(160) NOT NULL,
    prompt VARCHAR(255) NOT NULL,
    knowledge_code VARCHAR(32) NOT NULL,
    sort_order INT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE KEY uk_unit_spelling (unit_id, spelling),
    INDEX idx_unit_order (unit_id, sort_order),
    FOREIGN KEY (unit_id) REFERENCES practice_unit(id)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS practice_session (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    unit_id BIGINT NOT NULL,
    unit_name VARCHAR(80) NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'IN_PROGRESS',
    created_at DATETIME(3) NOT NULL,
    completed_at DATETIME(3),
    source_session_id BIGINT UNIQUE,
    INDEX idx_user_status_date (user_id, status, created_at),
    FOREIGN KEY (user_id) REFERENCES sys_user(id),
    FOREIGN KEY (unit_id) REFERENCES practice_unit(id),
    FOREIGN KEY (source_session_id) REFERENCES practice_session(id)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS practice_item (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    session_id BIGINT NOT NULL,
    word_id BIGINT NOT NULL,
    position INT NOT NULL,
    prompt VARCHAR(420) NOT NULL,
    expected_spelling VARCHAR(64) NOT NULL,
    knowledge_code VARCHAR(32) NOT NULL,
    opened_at DATETIME(3),
    submitted_answer VARCHAR(128),
    correct BOOLEAN,
    answered_at DATETIME(3),
    elapsed_ms BIGINT,
    asr_text VARCHAR(255),
    source VARCHAR(16) NOT NULL DEFAULT 'WEB',
    repeat_count INT NOT NULL DEFAULT 0,
    pause_ms BIGINT,
    response_ms BIGINT,
    UNIQUE KEY uk_session_position (session_id, position),
    FOREIGN KEY (session_id) REFERENCES practice_session(id),
    FOREIGN KEY (word_id) REFERENCES practice_word(id)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS practice_knowledge (
    code VARCHAR(32) PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    description VARCHAR(500) NOT NULL,
    error_notes VARCHAR(500) NOT NULL DEFAULT '',
    enabled BOOLEAN NOT NULL DEFAULT TRUE
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS practice_event (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    session_key VARCHAR(80) NOT NULL,
    event_type VARCHAR(40) NOT NULL,
    occurred_at DATETIME(3),
    source VARCHAR(16) NOT NULL DEFAULT 'DEVICE',
    payload TEXT NOT NULL,
    created_at DATETIME(3) NOT NULL,
    INDEX idx_event_user_time (user_id, created_at),
    INDEX idx_event_session (user_id, session_key),
    FOREIGN KEY (user_id) REFERENCES sys_user(id)
) CHARACTER SET utf8mb4;
