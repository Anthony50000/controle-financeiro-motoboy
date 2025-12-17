package br.edu.uninter.controlefinanceiro.model;

import java.time.LocalDate;

/**
 * Entidade de domínio (futura persistência).
 * Representa uma corrida registrada pelo entregador.
 */
public class Ride {
  private String id;
  private LocalDate date;
  private Integer valueCents;
  private String notes;

  public Ride() {}

  public Ride(String id, LocalDate date, Integer valueCents, String notes) {
    this.id = id;
    this.date = date;
    this.valueCents = valueCents;
    this.notes = notes;
  }

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }

  public LocalDate getDate() { return date; }
  public void setDate(LocalDate date) { this.date = date; }

  public Integer getValueCents() { return valueCents; }
  public void setValueCents(Integer valueCents) { this.valueCents = valueCents; }

  public String getNotes() { return notes; }
  public void setNotes(String notes) { this.notes = notes; }
}


