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
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `abonados`
--

LOCK TABLES `abonados` WRITE;
/*!40000 ALTER TABLE `abonados` DISABLE KEYS */;
INSERT INTO `abonados` VALUES (1,'Carlos','Martinez','8888-1111','Casa 1','2026-01-01','Activo'),(2,'Ana','Gomez','8888-2222','Lote 2','2026-01-01','Activo'),(3,'Luis','Rodriguez','8888-3333','Casa 3','2026-01-01','Activo'),(4,'Maria','Lopez','8888-4444','Lote 4','2026-01-01','Activo'),(5,'Jorge','Perez','8888-5555','Casa 5','2026-01-01','Activo'),(6,'Elena','Torres','8888-6666','Lote 6','2026-01-01','Activo'),(7,'Diego','Flores','8888-7777','Casa 7','2026-01-01','Activo'),(8,'Sofia','Castillo','8888-8888','Lote 8','2026-01-01','Activo'),(9,'Pedro','Ramirez','8888-9999','Casa 9','2026-01-01','Activo'),(10,'Lucia','Fernandez','7777-1111','Lote 10','2026-01-01','Activo'),(11,'Valeria','Rivera','7777-2222','Casa 11','2026-03-01','Activo'),(12,'Andres','Suarez','7777-3333','Lote 12','2026-03-01','Activo'),(13,'Camila','Rojas','7777-4444','Casa 13','2026-03-01','Activo'),(14,'Mateo','Herrera','7777-5555','Lote 14','2026-03-01','Activo'),(15,'Isabella','Diaz','7777-6666','Casa 15','2026-03-01','Activo'),(16,'Santiago','Reyes','7777-7777','Lote 16','2026-06-01','Activo'),(17,'Martina','Castro','7777-8888','Casa 17','2026-06-01','Activo'),(18,'Sebastian','Ortiz','7777-9999','Lote 18','2026-06-01','Activo'),(19,'Valentina','Morales','6666-1111','Casa 19','2026-06-01','Activo'),(20,'Alejandro','Vargas','6666-2222','Lote 20','2026-06-01','Activo'),(21,'Luciana','Mendoza','6666-3333','Casa 21','2026-09-01','Activo'),(22,'Nicolas','Silva','6666-4444','Lote 22','2026-09-01','Activo'),(23,'Daniela','Romero','6666-5555','Casa 23','2026-09-01','Activo'),(24,'David','Torres','6666-6666','Lote 24','2026-09-01','Activo'),(25,'Sara','Cruz','6666-7777','Casa 25','2026-09-01','Activo');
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

-- Dump completed on 2026-12-03 18:07:40
