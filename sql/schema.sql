-- Encuesta de Ambiente Escolar 2026
-- Puedes importar este archivo desde phpMyAdmin (XAMPP) o ejecutar: npm run db:init

CREATE DATABASE IF NOT EXISTS encuesta_escolar CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE encuesta_escolar;

-- Personas que pueden entrar al panel (administrador y psicología)
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  name VARCHAR(190) NULL,
  picture VARCHAR(500) NULL,
  role ENUM('admin','psicologia') NOT NULL DEFAULT 'psicologia',
  active TINYINT(1) NOT NULL DEFAULT 1,
  last_login DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sesiones del panel (se guarda el hash del token, nunca el token)
CREATE TABLE IF NOT EXISTS sessions (
  id CHAR(64) NOT NULL PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sessions_user (user_id),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Estado de cada encuesta (abierta / cerrada)
CREATE TABLE IF NOT EXISTS survey_settings (
  slug VARCHAR(40) NOT NULL PRIMARY KEY,
  is_open TINYINT(1) NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO survey_settings (slug, is_open) VALUES ('preescolar',1),('primaria',1),('bachillerato',1);

-- Una fila por encuesta respondida
CREATE TABLE IF NOT EXISTS responses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  survey_slug VARCHAR(40) NOT NULL,
  student_name VARCHAR(190) NOT NULL,
  course VARCHAR(20) NOT NULL,
  has_alert TINYINT(1) NOT NULL DEFAULT 0,
  reviewed TINYINT(1) NOT NULL DEFAULT 0,
  reviewed_by INT UNSIGNED NULL,
  reviewed_at DATETIME NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_resp_survey (survey_slug, created_at),
  INDEX idx_resp_course (survey_slug, course),
  INDEX idx_resp_alert (has_alert, reviewed),
  CONSTRAINT fk_resp_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Una fila por respuesta a cada pregunta
CREATE TABLE IF NOT EXISTS answers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  response_id INT UNSIGNED NOT NULL,
  question_id VARCHAR(20) NOT NULL,
  value_num TINYINT NULL,
  value_text TEXT NULL,
  INDEX idx_ans_resp (response_id),
  INDEX idx_ans_q (question_id),
  CONSTRAINT fk_ans_resp FOREIGN KEY (response_id) REFERENCES responses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
