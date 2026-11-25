package de.thkoeln.bpalab.kundendatensystem.versicherung.domain

import jakarta.persistence.Column
import jakarta.persistence.MappedSuperclass


@MappedSuperclass
abstract class Person {

    @Column
    var vorname: String? = null

    @Column
    var nachname: String? = null

    @Column
    var email: String? = null

}
