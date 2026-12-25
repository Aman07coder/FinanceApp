"use client"
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/input';
import React, { useState } from 'react'
import { toast } from 'sonner';
import { createExpense } from '../../actions';

function AddExpenses({budgets,budgetId,refreshData}) {

    const [name, setName] = useState('');
    const [amount, setAmount] = useState('');

 

    const addNewExpense = async () => {
        try {
            const result = await createExpense(budgetId, { name, amount });
            if (!result) {
                toast.error('Budget not found.');
                return;
            }
            const overspent = Number(budgets?.totalSpend ?? 0) + Number(amount) > Number(budgets?.amount);
            setAmount('');
            setName('');
            toast.success(overspent ? 'Expense added! You exceeded your budget.' : 'New Expense Added!');
            refreshData?.();
        } catch {
            toast.error('Unable to add expense. Enter a valid name and positive amount.');
        }
    };

    return (
        <div className='border-2 border-primary p-5 rounded-lg'>
            <h2 className='font-bold text-lg'>Add Expense</h2>

            <div className='mt-2'>
                <label className='text-black font-medium my-1'>Expense Name</label>
                <Input
                    placeholder='e.g Cleaner'
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
            </div>
        
            <div className='mt-2'>
                <label className='text-black font-medium my-1'>Expense Amount</label>
                <Input
                    placeholder='e.g 50'
                    type='number'
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                />
            </div>
            <Button
                disabled={!(budgetId && name && amount)}
                onClick={addNewExpense}
                className='mt-3 w-full'>
                Add New Expense
            </Button>

        </div>
    )
}

export default AddExpenses