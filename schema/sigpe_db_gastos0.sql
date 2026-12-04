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
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `gastos`
--

LOCK TABLES `gastos` WRITE;
/*!40000 ALTER TABLE `gastos` DISABLE KEYS */;
INSERT INTO `gastos` VALUES (1,1,2,'2026-01-15','Reparación de la bomba principal del sector norte.',12500.00,'Reparación Bomba'),(2,2,1,'2026-01-20','Factura de energía eléctrica correspondiente a Enero.',3200.00,'Pago Energía Enero'),(3,3,2,'2026-02-10','Adquisición de insumos químicos para potabilización.',4500.00,'Compra de Cloro'),(4,2,1,'2026-02-18','Factura de energía eléctrica correspondiente a Febrero.',3100.00,'Pago Energía Febrero'),(5,4,1,'2026-03-05','Compra de papel, tinta y material de oficina.',1200.00,'Útiles de Oficina'),(6,1,2,'2026-03-20','Cambio de válvulas de control en la red principal.',8500.00,'Mantenimiento Válvulas'),(7,2,1,'2026-04-18','Factura de energía eléctrica correspondiente a Abril.',3350.00,'Pago Energía Abril'),(8,5,2,'2026-05-10','Imprevistos operativos y gastos menores de la junta.',2000.00,'Gastos Varios'),(9,1,2,'2026-06-12','Reparación de fuga de agua en el sector 4.',11000.00,'Reparación de Fuga'),(10,2,1,'2026-07-20','Factura de energía eléctrica correspondiente a Julio.',3600.00,'Pago Energía Julio'),(11,3,2,'2026-08-05','Compra de químicos para el tratamiento del agua.',4800.00,'Compra de Químicos'),(12,1,2,'2026-09-15','Reemplazo de tubería dañada en la calle principal.',15000.00,'Cambio de Tubería'),(13,2,1,'2026-10-18','Factura de energía eléctrica correspondiente a Octubre.',3400.00,'Pago Energía Octubre'),(14,4,1,'2026-11-20','Pago de licencias de software administrativo (SIGPE).',5000.00,'Renovación Software'),(15,5,2,'2026-12-10','Aguinaldo y cena para el personal de la junta.',7500.00,'Cena de Fin de Año'),(16,6,5,'2026-12-03','Se pago el mes de diciembre ',600.00,'Pago de Internet'),(17,5,3,'2026-12-03','Compra de adornos para la comunidad',3200.00,'Decoracion Navideña');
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

-- Dump completed on 2026-12-03 18:07:41
