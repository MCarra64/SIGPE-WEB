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
-- Table structure for table `gastos`
--

DROP TABLE IF EXISTS `gastos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `gastos` (
  `id_gasto` int NOT NULL AUTO_INCREMENT,
  `id_categoria_gasto` int NOT NULL,
  `id_usuario` int NOT NULL,
  `fecha` date NOT NULL,
  `descripcion` text,
  `monto` decimal(12,2) NOT NULL,
  `titular` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id_gasto`),
  KEY `fk_gastos_categorias` (`id_categoria_gasto`),
  KEY `fk_gastos_usuarios` (`id_usuario`),
  CONSTRAINT `fk_gastos_categorias` FOREIGN KEY (`id_categoria_gasto`) REFERENCES `categorias_gasto` (`id_categoria_gasto`),
  CONSTRAINT `fk_gastos_usuarios` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gastos`
--

LOCK TABLES `gastos` WRITE;
/*!40000 ALTER TABLE `gastos` DISABLE KEYS */;
INSERT INTO `gastos` VALUES (1,1,2,'2026-01-15','Reparación de bomba',450.00,NULL),(2,2,1,'2026-01-20','Pago energía Enero',850.00,NULL),(3,1,2,'2026-02-10','Compra de tubería',200.00,NULL),(4,2,1,'2026-02-18','Pago energía Febrero',820.00,NULL),(5,3,2,'2026-03-05','Cloro y químicos',300.00,NULL),(6,2,1,'2026-03-20','Pago energía Marzo',810.00,NULL),(7,1,2,'2026-04-12','Mantenimiento tanque',500.00,NULL),(8,4,1,'2026-04-25','Útiles de oficina',150.00,NULL),(9,2,1,'2026-05-18','Pago energía Mayo',900.00,NULL),(10,1,2,'2026-06-10','Reparación de fuga',350.00,NULL),(11,2,1,'2026-07-20','Pago energía Julio',950.00,NULL),(12,3,2,'2026-08-05','Compra de cloro',250.00,NULL),(13,2,1,'2026-09-18','Pago energía Septiembre',880.00,NULL),(14,1,2,'2026-10-10','Cambio de válvulas',400.00,NULL),(15,2,1,'2026-11-20','Pago energía Noviembre',920.00,NULL);
/*!40000 ALTER TABLE `gastos` ENABLE KEYS */;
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
