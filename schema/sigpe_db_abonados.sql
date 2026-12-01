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
-- Table structure for table `abonados`
--

DROP TABLE IF EXISTS `abonados`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `abonados` (
  `id_abonado` int NOT NULL AUTO_INCREMENT,
  `nombres` varchar(150) NOT NULL,
  `apellidos` varchar(150) NOT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `direccion` text,
  `fecha_registro` date DEFAULT (curdate()),
  `estado` varchar(20) DEFAULT 'Activo',
  PRIMARY KEY (`id_abonado`)
) ENGINE=InnoDB AUTO_INCREMENT=33 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `abonados`
--

LOCK TABLES `abonados` WRITE;
/*!40000 ALTER TABLE `abonados` DISABLE KEYS */;
INSERT INTO `abonados` VALUES (1,'Maria','Rodriguez','9999-1111','Casa 1','2026-01-01','Activo'),(2,'Juan','Silva','9999-2222','Lote 2','2026-01-01','Activo'),(3,'Ana','Lopez','9999-3333','Casa 3','2026-01-01','Activo'),(4,'Pedro','Martinez','9999-4444','Lote 4','2026-01-01','Activo'),(5,'Lucia','Fernandez','9999-5555','Casa 5','2026-01-01','Activo'),(6,'Jorge','Perez','9999-6666','Lote 6','2026-01-01','Activo'),(7,'Sofia','Castillo','9999-7777','Casa 7','2026-01-01','Activo'),(8,'Luis','Ramirez','9999-8888','Lote 8','2026-01-01','Activo'),(9,'Elena','Torres','8888-1111','Casa 9','2026-01-01','Activo'),(10,'Diego','Flores','8888-2222','Lote 10','2026-01-01','Activo'),(11,'Valeria','Rivera','8888-3333','Casa 11','2026-04-01','Activo'),(12,'Carlos','Mendoza','8888-4444','Lote 12','2026-04-01','Activo'),(13,'Patricia','Cruz','8888-5555','Casa 13','2026-04-01','Activo'),(14,'Jose','Ortiz','8888-6666','Lote 14','2026-04-01','Activo'),(15,'Gabriela','Morales','8888-7777','Casa 15','2026-04-01','Activo'),(16,'Ricardo','Vargas','8888-8888','Lote 16','2026-04-01','Activo'),(17,'Daniela','Romero','8888-9999','Casa 17','2026-04-01','Activo'),(18,'Andres','Suarez','7777-1111','Lote 18','2026-04-01','Activo'),(19,'Camila','Rojas','7777-2222','Casa 19','2026-04-01','Activo'),(20,'Mateo','Herrera','7777-3333','Lote 20','2026-04-01','Activo'),(21,'Valentina','Diaz','7777-4444','Casa 21','2026-08-01','Activo'),(22,'Santiago','Reyes','7777-5555','Lote 22','2026-08-01','Activo'),(23,'Isabella','Morales','7777-6666','Casa 23','2026-08-01','Activo'),(24,'Sebastian','Castro','7777-7777','Lote 24','2026-08-01','Activo'),(25,'Martina','Lopez','7777-8888','Casa 25','2026-08-01','Activo'),(26,'Alejandro','Gomez','7777-9999','Lote 26','2026-08-01','Activo'),(27,'Luciana','Perez','6666-1111','Casa 27','2026-08-01','Activo'),(28,'Nicolas','Silva','6666-2222','Lote 28','2026-08-01','Activo'),(29,'Sara','Mendoza','6666-3333','Casa 29','2026-08-01','Activo'),(30,'David','Torres','6666-4444','Lote 30','2026-08-01','Activo'),(31,'Alejandro','Gomez','7777-9999','Casa 26','2026-11-28','Activo'),(32,'Patricia','Cruz','9999-7777','Casa 2','2026-11-28','Activo');
/*!40000 ALTER TABLE `abonados` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-30 23:54:47
