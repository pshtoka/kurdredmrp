-- KURD REDM RP Database Schema
-- Generated for phpMyAdmin

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE IF NOT EXISTS `categories` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `icon` varchar(100) DEFAULT 'gavel',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`name`, `icon`) VALUES
('GENERAL', 'gavel'),
('POLICE', 'user-nurse'),
('MEDIC', 'suitcase-medical'),
('GANG', 'skull');

-- --------------------------------------------------------

--
-- Table structure for table `rules`
--

CREATE TABLE IF NOT EXISTS `rules` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `category` varchar(100) NOT NULL,
  `title` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `severity` varchar(50) DEFAULT 'Medium',
  `punishment` varchar(255) DEFAULT 'Warning',
  `custom_icon` varchar(100) DEFAULT '',
  `image_url` varchar(255) DEFAULT '',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `rules`
--

INSERT INTO `rules` (`category`, `title`, `content`, `severity`, `punishment`) VALUES
('GENERAL', 'Respect Others', 'You must respect everyone. No racism or toxicity.', 'High', 'Perm Ban'),
('GENERAL', 'Fail Roleplay', 'Breaking character OOC during RP scenarios is strictly forbidden.', 'Medium', 'Warning'),
('GANG', 'Random Deathmatch (RDM)', 'Attacking or killing someone without proper RP initiation is forbidden.', 'Critical', 'Temp Ban'),
('POLICE', 'Fear RP & Value of Life', 'You must value your life. If a gun is aimed at your head, you must surrender.', 'High', 'Warning');

-- --------------------------------------------------------

--
-- Table structure for table `shop`
--

CREATE TABLE IF NOT EXISTS `shop` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `category` varchar(100) NOT NULL,
  `image_url` varchar(255) DEFAULT '',
  `description` text NOT NULL,
  `discount` int(11) DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `shop`
--

INSERT INTO `shop` (`title`, `price`, `category`, `image_url`, `description`) VALUES
('ULTIMATE VIP PLUS', 25.00, 'VIP', 'https://placehold.co/400x250/111/f93838?text=VIP+PACK', 'Get exclusive access to private cars, custom tags, and prioritized queue placement.'),
('1,000,000 COINS', 10.00, 'COINS', 'https://placehold.co/400x250/111/f93838?text=COINS', 'Instantly boost your in-game bank balance with one million server coins.');

-- --------------------------------------------------------

--
-- Table structure for table `staff`
--

CREATE TABLE IF NOT EXISTS `staff` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `role` varchar(100) NOT NULL,
  `description` text DEFAULT '',
  `status` varchar(20) DEFAULT 'offline',
  `avatar_url` varchar(255) DEFAULT '',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `staff`
--

INSERT INTO `staff` (`name`, `role`, `description`, `status`) VALUES
('DILON', 'OWNER', 'Founder & Lead Developer', 'online');

-- --------------------------------------------------------

--
-- Table structure for table `tournaments`
--

CREATE TABLE IF NOT EXISTS `tournaments` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `clan_name` varchar(255) NOT NULL,
  `owner_name` varchar(255) NOT NULL,
  `members` text NOT NULL,
  `reserve` varchar(255) DEFAULT '',
  `status` varchar(50) DEFAULT 'pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------

--
-- Table structure for table `settings`
--

CREATE TABLE IF NOT EXISTS `settings` (
  `setting_key` varchar(100) NOT NULL,
  `setting_value` text NOT NULL,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `settings`
--

INSERT INTO `settings` (`setting_key`, `setting_value`) VALUES
('hero_content', '{"topTitle":"WELCOME TO","highlightTitle":"KURD REDM","subtitle":"Experience the most immersive Kurdish Red Dead Redemption 2 roleplay server. Create your story, build your legacy, and live the Wild West.","btnText":"JOIN SERVER NOW","btnLink":"redm://connect/q9zjkp"}'),
('server_stats', '{"jobs":"20+","scripts":"50+","members":"200+"}'),
('bracket_data', '[]');

-- --------------------------------------------------------

--
-- Table structure for table `alerts`
--

CREATE TABLE IF NOT EXISTS `alerts` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `text` text NOT NULL,
  `status` varchar(20) DEFAULT 'active',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `alerts`
--

INSERT INTO `alerts` (`text`, `status`) VALUES
('Welcome to the new premium Kurd RedM RP experience!', 'active');

-- --------------------------------------------------------

--
-- Table structure for table `features`
--

CREATE TABLE IF NOT EXISTS `features` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `icon` varchar(100) DEFAULT 'star',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `features` (`title`, `description`, `icon`) VALUES
('REALISTIC ECONOMY', 'A dynamic player-driven economy.', 'coins'),
('CRIMINAL UNDERWORLD', 'Join or create gangs.', 'skull'),
('LEGAL JOBS', 'Work as a Sheriff or Doctor.', 'briefcase');

--
-- Table structure for table `admins`
--

CREATE TABLE IF NOT EXISTS `admins` (
    `id` int(11) NOT NULL AUTO_INCREMENT,
    `username` varchar(50) NOT NULL UNIQUE,
    `password` varchar(255) NOT NULL,
    `role` enum('superadmin', 'admin') DEFAULT 'admin',
    `created_at` timestamp DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Default admin: user: admin, pass: admin123 (hashed)
--
INSERT INTO `admins` (`username`, `password`, `role`) VALUES
('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'superadmin')
ON DUPLICATE KEY UPDATE username=username;

COMMIT;
