<template>
  <el-card class="panel">
    <template #header>
      <div class="card-header-cloud">
        <strong>Реестр управления Битрикс24</strong>
      </div>
    </template>

    <BitrixTable />
  </el-card>
</template>

<script setup>
import BitrixTable from './components/Table.vue'
</script>
