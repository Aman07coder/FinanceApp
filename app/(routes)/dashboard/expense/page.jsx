'use client'
import React, { useEffect, useState } from 'react'
import { listExpenses } from '../actions';
import { toast } from 'sonner';
import ExpenseListTable from '../expenses/_components/ExpenseListTable'
import { useUser } from '@clerk/nextjs';

function Expense() {

    const {user} = useUser();
    const [expensesList , setExpensesList ] = useState([]);

     useEffect(() => {
            if (user) {
                getAllExpenses();
            }
        }, [user]);

    const getAllExpenses = async () => {
        try {
            setExpensesList(await listExpenses());
        } catch {
            toast.error('Unable to load expenses.');
        }
    };

  return (
    <div className='p-5'>
        
        <div className='font-bold text-3xl '>My Expenses</div>
        <ExpenseListTable expensesList={expensesList} refreshData={()=>getAllExpenses()} />
    </div>
   
  )
}

export default Expense