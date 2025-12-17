package br.edu.uninter.controlefinanceiro.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Controller de relatórios (futuro).
 * Aqui poderia expor lucro diário/semanal/mensal via API.
 */
@RestController
@RequestMapping("/api/reports")
public class ReportController {

  @GetMapping("/health")
  public String health() {
    return "ReportController OK (placeholder).";
  }
}


