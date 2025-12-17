package br.edu.uninter.controlefinanceiro;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Backend preparado para futura API Spring Boot.
 * Observação: a versão 1 do projeto funciona offline (front-end + localStorage).
 */
@SpringBootApplication
public class ControleFinanceiroApplication {
  public static void main(String[] args) {
    SpringApplication.run(ControleFinanceiroApplication.class, args);
  }
}


