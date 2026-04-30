variable "location" {
  default     = "centralus"
  description = "The Azure Region"
}

variable "project_name" {
  default = "nutrisolver"
}

variable "environment" {
  default = "dev"
}

variable "db_password" {
  description = "Administrator password for PostgreSQL"
  sensitive   = true
}

variable "my_ip_address" {
  description = "My local IP address to allow firewall access (e.g. 1.2.3.4)"
}
