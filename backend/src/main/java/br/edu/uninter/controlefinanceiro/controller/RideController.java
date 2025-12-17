package br.edu.uninter.controlefinanceiro.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Controller de corridas (futuro).
 * Nesta etapa, não há integração com o front-end (offline/localStorage).
 */
@RestController
@RequestMapping("/api/rides")
public class RideController {

  @GetMapping
  public String placeholder() {
    return "RideController OK (placeholder).";
  }
}


