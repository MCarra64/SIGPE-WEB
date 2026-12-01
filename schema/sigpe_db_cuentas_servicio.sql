CREATE DATABASE  IF NOT EXISTS `sigpe_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `sigpe_db`;
-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: sigpe_db
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `cuentas_servicio`
--

DROP TABLE IF EXISTS `cuentas_servicio`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cuentas_servicio` (
  `id_cuenta` int NOT NULL AUTO_INCREMENT,
  `id_abonado` int NOT NULL,
  `numero_cuenta` varchar(50) NOT NULL,
  `fecha_inicio` date DEFAULT NULL,
  `estado` varchar(20) DEFAULT 'Activo',
  PRIMARY KEY (`id_cuenta`),
  UNIQUE KEY `numero_cuenta` (`numero_cuenta`),
  KEY `fk_cuentas_abonados` (`id_abonado`),
  CONSTRAINT `fk_cuentas_abonados` FOREIGN KEY (`id_abonado`) REFERENCES `abonados` (`id_abonado`)
) ENGINE=InnoDB AUTO_INCREMENT=34 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cuentas_servicio`
--

LOCK TABLES `cuentas_servicio` WRITE;
/*!40000 ALTER TABLE `cuentas_servicio` DISABLE KEYS */;
INSERT INTO `cuentas_servicio` VALUES (1,1,'SRV-1-26','2026-01-01','Activo'),(2,2,'SRV-2-26','2026-01-01','Activo'),(3,3,'SRV-3-26','2026-01-01','Activo'),(4,4,'SRV-4-26','2026-01-01','Activo'),(5,5,'SRV-5-26','2026-01-01','Activo'),(6,6,'SRV-6-26','2026-01-01','Activo'),(7,7,'SRV-7-26','2026-01-01','Activo'),(8,8,'SRV-8-26','2026-01-01','Activo'),(9,9,'SRV-9-26','2026-01-01','Activo'),(10,10,'SRV-10-26','2026-01-01','Activo'),(11,11,'SRV-11-26','2026-04-01','Activo'),(12,12,'SRV-12-26','2026-04-01','Activo'),(13,13,'SRV-13-26','2026-04-01','Activo'),(14,14,'SRV-14-26','2026-04-01','Activo'),(15,15,'SRV-15-26','2026-04-01','Activo'),(16,16,'SRV-16-26','2026-04-01','Activo'),(17,17,'SRV-17-26','2026-04-01','Activo'),(18,18,'SRV-18-26','2026-04-01','Activo'),(19,19,'SRV-19-26','2026-04-01','Activo'),(20,20,'SRV-20-26','2026-04-01','Activo'),(21,21,'SRV-21-26','2026-08-01','Activo'),(22,22,'SRV-22-26','2026-08-01','Activo'),(23,23,'SRV-23-26','2026-08-01','Activo'),(24,24,'SRV-24-26','2026-08-01','Activo'),(25,25,'SRV-25-26','2026-08-01','Activo'),(26,26,'SRV-26-26','2026-08-01','Activo'),(27,27,'SRV-27-26','2026-08-01','Activo'),(28,28,'SRV-28-26','2026-08-01','Activo'),(29,29,'SRV-29-26','2026-08-01','Activo'),(30,30,'SRV-30-26','2026-08-01','Activo'),(32,31,'SRV-31-783','2026-11-01','Activo'),(33,32,'SRV-32-789','2026-09-01','Activo');
/*!40000 ALTER TABLE `cuentas_servicio` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-30 23:54:46
