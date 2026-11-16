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
) ENGINE=InnoDB AUTO_INCREMENT=31 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `abonados`
--

LOCK TABLES `abonados` WRITE;
/*!40000 ALTER TABLE `abonados` DISABLE KEYS */;
INSERT INTO `abonados` VALUES (1,'Maria','Rodriguez','9999-1111','Casa 42-A','2026-05-01','Activo'),(2,'Juan Carlos','Silva','9999-2222','Lote 15-B','2026-05-02','Activo'),(3,'Ana','Lopez','9999-3333','Casa 8','2026-05-03','Activo'),(4,'Fernando','Mendoza','9999-4444','Lote 99-C','2026-05-04','Activo'),(5,'Carmen','Gomez','9999-5555','Casa 12','2026-05-05','Activo'),(6,'Pedro','Martinez','9999-6666','Lote 5-A','2026-06-10','Activo'),(7,'Lucia','Fernandez','9999-7777','Casa 30','2026-06-15','Activo'),(8,'Jorge','Perez','9999-8888','Lote 7-B','2026-07-01','Activo'),(9,'Sofia','Castillo','9999-9999','Casa 44','2026-07-05','Activo'),(10,'Luis','Ramirez','8888-1111','Lote 22-C','2026-07-10','Activo'),(11,'Elena','Torres','8888-2222','Casa 9','2026-08-01','Activo'),(12,'Diego','Flores','8888-3333','Lote 11-A','2026-08-10','Activo'),(13,'Valeria','Rivera','8888-4444','Casa 18','2026-08-15','Activo'),(14,'Carlos','Mendoza','8888-5555','Lote 88-B','2026-08-20','Activo'),(15,'Patricia','Cruz','8888-6666','Casa 2','2026-09-01','Activo'),(16,'Jose','Ortiz','8888-7777','Lote 14-D','2026-09-05','Activo'),(17,'Gabriela','Morales','8888-8888','Casa 55','2026-09-10','Activo'),(18,'Ricardo','Vargas','8888-9999','Lote 3-F','2026-09-15','Activo'),(19,'Daniela','Romero','7777-1111','Casa 77','2026-10-01','Activo'),(20,'Andres','Suarez','7777-2222','Lote 60-E','2026-10-05','Activo'),(21,'Camila','Rojas','7777-3333','Casa 15','2026-10-10','Activo'),(22,'Mateo','Herrera','7777-4444','Lote 8-C','2026-10-15','Activo'),(23,'Valentina','Diaz','7777-5555','Casa 22','2026-10-20','Activo'),(24,'Santiago','Reyes','7777-6666','Lote 4-A','2026-10-25','Activo'),(25,'Isabella','Morales','7777-7777','Casa 99','2026-11-01','Activo'),(26,'Sebastian','Castro','7777-8888','Lote 12-B','2026-11-02','Activo'),(27,'Martina','Lopez','7777-9999','Casa 33','2026-11-03','Activo'),(28,'Alejandro','Gomez','6666-1111','Lote 50-D','2026-11-04','Activo'),(29,'Luciana','Perez','6666-2222','Casa 10','2026-11-05','Activo'),(30,'Nicolas','Silva','6666-3333','Lote 2-A','2026-11-06','Activo');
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

-- Dump completed on 2026-11-15 23:59:38
