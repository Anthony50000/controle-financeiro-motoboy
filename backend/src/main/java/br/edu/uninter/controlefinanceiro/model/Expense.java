package br.edu.uninter.controlefinanceiro.model;

import java.time.LocalDate;

/**
 * Entidade de domínio (futura persistência).
 * Representa uma despesa registrada pelo entregador.
 */
public class Expense {
  private String id;
  private LocalDate date;
  private String category;
  private Integer valueCents;

  public Expense() {}

  public Expense(String id, LocalDate date, String category, Integer valueCents) {
    this.id = id;
    this.date = date;
    this.category = category;
    this.valueCents = valueCents;
  }

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }

  public LocalDate getDate() { return date; }
  public void setDate(LocalDate date) { this.date = date; }

  public String getCategory() { return category; }
  public void setCategory(String category) { this.category = category; }

  public Integer getValueCents() { return valueCents; }
  public void setValueCents(Integer valueCents) { this.valueCents = valueCents; }
}


