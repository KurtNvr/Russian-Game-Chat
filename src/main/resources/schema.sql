CREATE TABLE servers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    owner_id BIGINT,
    icon_url VARCHAR(500),
    created_at TIMESTAMP
);

CREATE TABLE server_members (
    server_id BIGINT,
    user_id BIGINT,
    joined_at TIMESTAMP,
    PRIMARY KEY (server_id, user_id)
);