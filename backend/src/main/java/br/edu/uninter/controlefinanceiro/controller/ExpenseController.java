package br.edu.uninter.controlefinanceiro.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Controller de despesas (futuro).
 */
@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

  @GetMapping
  public String placeholder() {
    return "ExpenseController OK (placeholder).";
  }
}


